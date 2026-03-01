"""
services/summary_service.py

Core analysis logic supporting CSV, JSON, and Excel files.
"""

from __future__ import annotations

import csv
import io
import json
import math
from typing import Any, Dict, Optional

import chardet
import numpy as np
import pandas as pd

from schemas import ColumnSummary, DatasetSummary

MAX_ROWS = 200_000


def _safe_float(value: Any) -> Optional[float]:
    try:
        v = float(value)
        return v if math.isfinite(v) else None
    except (TypeError, ValueError):
        return None


def _detect_encoding(raw_bytes: bytes) -> str:
    result = chardet.detect(raw_bytes)
    encoding = result.get("encoding") or "utf-8"
    return encoding.replace("ISO-8859", "latin-1") if "ISO-8859" in encoding else encoding


def _detect_delimiter(sample_text: str) -> str:
    try:
        dialect = csv.Sniffer().sniff(sample_text[:4096], delimiters=",;\t|")
        return dialect.delimiter
    except csv.Error:
        return ","


def _load_dataframe(raw_bytes: bytes, ext: str) -> pd.DataFrame:
    if ext == ".json":
        try:
            text = raw_bytes.decode("utf-8", errors="replace")
            data = json.loads(text)
            if isinstance(data, list):
                return pd.DataFrame(data).head(MAX_ROWS)
            elif isinstance(data, dict):
                # Try records orientation or just wrap
                return pd.DataFrame(data).head(MAX_ROWS)
            else:
                raise ValueError("JSON must be an array of objects or a dict of arrays.")
        except json.JSONDecodeError as exc:
            raise ValueError(f"Could not parse JSON: {exc}") from exc

    elif ext in (".xlsx", ".xls"):
        try:
            return pd.read_excel(io.BytesIO(raw_bytes), nrows=MAX_ROWS)
        except Exception as exc:
            raise ValueError(f"Could not parse Excel file: {exc}") from exc

    else:  # CSV
        encoding = _detect_encoding(raw_bytes)
        try:
            text = raw_bytes.decode(encoding, errors="replace")
        except LookupError:
            text = raw_bytes.decode("utf-8", errors="replace")
        delimiter = _detect_delimiter(text)
        try:
            return pd.read_csv(
                io.StringIO(text),
                sep=delimiter,
                nrows=MAX_ROWS,
                on_bad_lines="skip",
                low_memory=False,
            )
        except Exception as exc:
            raise ValueError(f"Could not parse CSV: {exc}") from exc


def _build_column_summary(series: pd.Series) -> ColumnSummary:
    total = len(series)
    missing = int(series.isna().sum())
    missing_pct = round((missing / total) * 100, 2) if total > 0 else 0.0
    dtype_str = str(series.dtype)

    if pd.api.types.is_numeric_dtype(series):
        non_null = series.dropna()
        q1 = _safe_float(non_null.quantile(0.25))
        q3 = _safe_float(non_null.quantile(0.75))
        iqr = (q3 - q1) if (q1 is not None and q3 is not None) else None

        # IQR-based outliers
        outlier_count = 0
        outlier_pct = 0.0
        if iqr is not None and iqr > 0:
            lower = q1 - 1.5 * iqr
            upper = q3 + 1.5 * iqr
            outliers = non_null[(non_null < lower) | (non_null > upper)]
            outlier_count = len(outliers)
            outlier_pct = round((outlier_count / len(non_null)) * 100, 2) if len(non_null) > 0 else 0.0

        mean_val = _safe_float(non_null.mean())
        std_val = _safe_float(non_null.std())
        cv = round((std_val / abs(mean_val)) * 100, 2) if (mean_val and mean_val != 0 and std_val is not None) else None

        return ColumnSummary(
            dtype=dtype_str,
            missing_values=missing,
            missing_percentage=missing_pct,
            mean=mean_val,
            median=_safe_float(non_null.median()),
            min=_safe_float(non_null.min()),
            max=_safe_float(non_null.max()),
            std=std_val,
            q1=q1,
            q3=q3,
            iqr=_safe_float(iqr),
            skewness=_safe_float(non_null.skew()),
            kurtosis=_safe_float(non_null.kurtosis()),
            outlier_count=outlier_count,
            outlier_percentage=outlier_pct,
            cv=cv,
        )
    else:
        value_counts = series.value_counts().head(5)
        top_5 = {str(k): int(v) for k, v in value_counts.items()}
        return ColumnSummary(
            dtype=dtype_str,
            missing_values=missing,
            missing_percentage=missing_pct,
            unique_count=int(series.nunique()),
            top_5_values=top_5,
        )


def analyze_file(raw_bytes: bytes, ext: str) -> DatasetSummary:
    if not raw_bytes or not raw_bytes.strip():
        raise ValueError("Uploaded file is empty.")

    df = _load_dataframe(raw_bytes, ext)

    if df.empty or df.shape[0] == 0:
        raise ValueError("File contains no data rows.")
    if df.shape[1] == 0:
        raise ValueError("File contains no columns.")

    # Drop fully unnamed columns
    df = df.loc[:, ~df.columns.str.match(r"^Unnamed")]

    # --- Per-column summaries ---
    columns_summary: Dict[str, ColumnSummary] = {}
    for col in df.columns:
        columns_summary[str(col)] = _build_column_summary(df[col])

    # --- Data quality ---
    total_cells = df.shape[0] * df.shape[1]
    total_missing = int(df.isna().sum().sum())
    total_missing_pct = round((total_missing / total_cells) * 100, 2) if total_cells > 0 else 0.0
    duplicate_rows = int(df.duplicated().sum())
    duplicate_pct = round((duplicate_rows / df.shape[0]) * 100, 2)
    complete_rows = int(df.dropna().shape[0])
    complete_rows_pct = round((complete_rows / df.shape[0]) * 100, 2)

    # --- Correlation matrix (numeric only) ---
    numeric_df = df.select_dtypes(include="number")
    correlation_matrix = None
    if numeric_df.shape[1] >= 2:
        corr = numeric_df.corr(method="pearson")
        correlation_matrix = {
            str(col): {str(other): _safe_float(val) for other, val in row.items()}
            for col, row in corr.to_dict(orient="index").items()
        }

    numeric_count = sum(1 for s in columns_summary.values() if s.mean is not None)
    categorical_count = df.shape[1] - numeric_count

    return DatasetSummary(
        total_rows=int(df.shape[0]),
        total_columns=int(df.shape[1]),
        column_names=[str(c) for c in df.columns],
        data_types={str(c): str(df[c].dtype) for c in df.columns},
        columns=columns_summary,
        file_type=ext.lstrip("."),
        total_missing_cells=total_missing,
        total_missing_percentage=total_missing_pct,
        duplicate_rows=duplicate_rows,
        duplicate_percentage=duplicate_pct,
        complete_rows=complete_rows,
        complete_rows_percentage=complete_rows_pct,
        correlation_matrix=correlation_matrix,
        numeric_columns_count=numeric_count,
        categorical_columns_count=categorical_count,
    )
