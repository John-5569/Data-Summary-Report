"""
schemas.py – Pydantic models for the Data Analysis API response.
"""

from __future__ import annotations
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class ColumnSummary(BaseModel):
    """Statistics for a single column."""
    dtype: str
    missing_values: int
    missing_percentage: float

    # Numeric-only fields
    mean: Optional[float] = None
    median: Optional[float] = None
    min: Optional[float] = None
    max: Optional[float] = None
    std: Optional[float] = None
    q1: Optional[float] = None
    q3: Optional[float] = None
    iqr: Optional[float] = None
    skewness: Optional[float] = None
    kurtosis: Optional[float] = None
    outlier_count: Optional[int] = None
    outlier_percentage: Optional[float] = None
    cv: Optional[float] = None  # coefficient of variation

    # Categorical-only fields
    unique_count: Optional[int] = None
    top_5_values: Optional[Dict[str, int]] = None


class DatasetSummary(BaseModel):
    """Top-level summary returned by /upload-file/."""
    total_rows: int
    total_columns: int
    column_names: List[str]
    data_types: Dict[str, str]
    columns: Dict[str, ColumnSummary]
    file_type: str = "csv"

    # Data quality metrics
    total_missing_cells: int = 0
    total_missing_percentage: float = 0.0
    duplicate_rows: int = 0
    duplicate_percentage: float = 0.0
    complete_rows: int = 0
    complete_rows_percentage: float = 0.0

    # Correlation matrix (numeric cols only)
    correlation_matrix: Optional[Dict[str, Dict[str, Optional[float]]]] = None

    # Numeric summary stats
    numeric_columns_count: int = 0
    categorical_columns_count: int = 0
