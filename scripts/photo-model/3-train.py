"""Step 3. Trains the last part of the photo model: from a picture's 1,280 numbers to one of ten kinds of waste.

80% of the photos are used for learning. The other 20% are only used to measure how often the result is right.
The measured model is exactly the one that the app uses.
"""
import base64, json, sys
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split

BIN = {'battery': 'special', 'biological': 'wet', 'trash': 'mixed'}  # everything else is dry waste
data = np.load('vectors.npz')
kinds = np.array([name.split('_')[0] for name in data['f']])
learn, check, learn_kinds, check_kinds = train_test_split(data['x'], kinds, test_size=0.2, random_state=3, stratify=kinds)
model = LogisticRegression(C=10, max_iter=600).fit(learn, learn_kinds)

chance = model.predict_proba(check)
guess = model.classes_[chance.argmax(1)]
right = (guess == check_kinds).mean()
right_bin = np.mean([BIN.get(g, 'dry') == BIN.get(k, 'dry') for g, k in zip(guess, check_kinds)])
sure = chance.max(1) >= 0.5
print(f'{len(learn)} photos to learn from, {len(check)} to check with')
print(f'Right kind: {right:.1%}. Right bin: {right_bin:.1%}. When at least 50% sure ({sure.mean():.0%} of photos): {(guess == check_kinds)[sure].mean():.1%}')
print({k: f'{(guess == check_kinds)[check_kinds == k].mean():.0%}' for k in model.classes_})

weights = np.concatenate([model.coef_, model.intercept_[:, None]], axis=1).astype('<f4')
json.dump({'kinds': model.classes_.tolist(), 'weights': base64.b64encode(weights.tobytes()).decode()}, open(sys.argv[1], 'w'))
