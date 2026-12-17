from typing import List, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from app.ai.preprocessor import normalize_text, tokenize_and_normalize


def compute_text_similarity(text_a: str, text_b: str) -> Tuple[float, List[str]]:
    """
    Compute text similarity in [0, 1] combining Scikit-learn TF-IDF cosine
    similarity with normalized token overlap, returning (score, shared_keywords).
    """
    tokens_a = tokenize_and_normalize(text_a)
    tokens_b = tokenize_and_normalize(text_b)

    if not tokens_a or not tokens_b:
        return 0.0, []

    norm_a = " ".join(tokens_a)
    norm_b = " ".join(tokens_b)

    shared = sorted(set(tokens_a).intersection(set(tokens_b)))

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)
    try:
        tfidf_matrix = vectorizer.fit_transform([norm_a, norm_b])
        tfidf_sim = float(cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0])
    except ValueError:
        tfidf_sim = 0.0

    set_a, set_b = set(tokens_a), set(tokens_b)
    jaccard = len(shared) / len(set_a.union(set_b))
    overlap_coeff = len(shared) / min(len(set_a), len(set_b))

    # Blend TF-IDF cosine with semantic overlap so short item reports compare reliably
    blended = (0.55 * tfidf_sim) + (0.25 * jaccard) + (0.20 * overlap_coeff)
    return round(min(max(blended, 0.0), 1.0), 4), shared
