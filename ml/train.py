import random, joblib, sys
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, accuracy_score
from sklearn.pipeline import Pipeline, FeatureUnion
from sklearn.preprocessing import FunctionTransformer
from model import Shape, texts
from synth import card, split

def lines(n, test):
    pool = split(test)
    return [l for _ in range(n) for l in card(pool)]

random.seed(7); train = lines(6000, False)
random.seed(99); test = lines(1000, True)
clf = Pipeline([
    ("features", FeatureUnion([
        ("chars", Pipeline([("text", FunctionTransformer(texts)), ("tfidf", TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 4), min_df=3))])),
        ("shape", Shape())])),
    ("model", LogisticRegression(C=4, max_iter=2000))])
clf.fit(train, [l["role"] for l in train])
pred = clf.predict(test)
print(f"trained on {len(train)} lines, tested on {len(test)} synthetic lines with unseen words")
print(classification_report([l["role"] for l in test], pred, digits=3))
joblib.dump(clf, "role_model.joblib", compress=3)
