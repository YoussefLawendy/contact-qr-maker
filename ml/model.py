import re
import numpy as np
from sklearn.base import BaseEstimator, TransformerMixin

class Shape(BaseEstimator, TransformerMixin):
    """What a line looks like and where it sits."""
    def fit(self, X, y=None): return self
    def transform(self, X):
        out = []
        for l in X:
            t = l["text"]; n = max(1, len(t)); d = sum(c.isdigit() for c in t)
            out.append([d / n, d >= 8, "@" in t, bool(re.search(r"(www\.|https?:|\.(com|net|io|org|eg)\b)", t, re.I)), "," in t,
                        min(len(t.split()), 8) / 8, min(n, 60) / 60, l["h"], l["y"], l["x"], l["h"] >= .99])
        return np.array(out, float)

def texts(X): return [l["text"] for l in X]
