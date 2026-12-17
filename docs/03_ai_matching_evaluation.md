# 03. AI Matching Algorithm & Experimental Evaluation

## 1. Multi-Factor Weighted Formula
Implemented in `backend/app/ai/matcher.py`:

$$\text{Matching Score (\%)} = 100 \times \left( 0.25 S_{\text{text}} + 0.15 S_{\text{category}} + 0.10 S_{\text{color}} + 0.30 S_{\text{image}} + 0.10 S_{\text{location}} + 0.10 S_{\text{date}} \right)$$

### Component Breakdown
1. **Text Similarity (`text_similarity.py`)**: Synonym normalization (e.g., `school bag -> backpack`, `notebooks -> book`) followed by Scikit-learn `TfidfVectorizer(ngram_range=(1, 2))` cosine similarity blended with token Jaccard and overlap coefficient.
2. **Category Similarity (`matcher.py`)**: `1.0` for exact category match, `0.6` for parent/child match, `0.5` for sibling categories, `0.0` otherwise.
3. **Color Similarity (`preprocessor.py`)**: Maps color synonyms (e.g., `silver -> gray`, `navy -> blue`, `charcoal -> black`) and scores exact/multi-color/related color pairs.
4. **Image Similarity (`image_similarity.py`)**: Extracts OpenCV 144-bin 3D HSV histograms, 8-bin Sobel edge orientation histograms, 64-bit average perceptual hash (aHash), and optional ORB keypoint matching on local files.
5. **Location Similarity (`geo_temporal.py`)**: Haversine great-circle distance exponential decay ($\exp(-d / 0.5\text{ km})$) blended with location name token overlap.
6. **Date Similarity (`geo_temporal.py`)**: Temporal proximity decay favoring `date_found >= date_lost` ($\exp(-\Delta\text{days} / 10)$).

## 2. Weight Tuning & Evaluation
Administrators can adjust weights (`PUT /api/v1/matches/weights`, constrained to sum to `1.0`) and evaluate Precision, Recall, F1-Score, and Accuracy against the labeled campus benchmark dataset (`GET /api/v1/matches/evaluate`).
