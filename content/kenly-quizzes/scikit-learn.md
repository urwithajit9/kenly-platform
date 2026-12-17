<!-- Kenly seed quiz: scikit-learn. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] sk-b01
Which method trains a scikit-learn estimator on data `X` and labels `y`?
- [x] fit(X, y)
- [ ] train(X, y)
- [ ] learn(X, y)
- [ ] predict(X, y)
> Explanation: every scikit-learn estimator learns its parameters from data through the `fit` method.
> Topics: scikit-learn, estimator-api

## [Beginner] sk-b02
What is the main purpose of `train_test_split`?
- [x] To hold out part of the data so the model can be evaluated on samples it was not trained on
- [ ] To split features into numeric and categorical columns
- [ ] To divide a large dataset into chunks that fit in memory
- [ ] To separate the target column from the features
> Explanation: evaluating on held-out data gives an estimate of how the model generalizes.
> Topics: scikit-learn, model-evaluation

## [Beginner] sk-b03
Why do you pass `random_state=42` to functions like `train_test_split` or estimators like `RandomForestClassifier`?
- [x] To make the random parts of the procedure reproducible across runs
- [ ] To make the model more accurate
- [ ] To limit the model to 42 iterations
- [ ] To select 42 random features
> Explanation: fixing the seed makes shuffling, sampling and initialization produce the same results each run.
> Topics: scikit-learn, reproducibility

## [Beginner] sk-b04
What does `StandardScaler` do to each feature?
- [x] Subtracts the mean and divides by the standard deviation
- [ ] Rescales values to the range 0 to 1
- [ ] Removes outliers
- [ ] Converts values to integers
> Explanation: standardization gives each feature zero mean and unit variance based on the training data.
> Topics: scikit-learn, preprocessing, scaling

## [Beginner] sk-b05
What does `OneHotEncoder` do with a categorical column such as color with values red, green and blue?
- [x] Creates one binary column per category, with a 1 in the column for the sample's category
- [ ] Replaces each category with its frequency
- [ ] Maps the categories to 0, 1 and 2 in a single column
- [ ] Drops the column because models cannot use text
> Explanation: one-hot encoding represents each category as its own indicator column without implying an order.
> Topics: scikit-learn, preprocessing, encoding

## [Beginner] sk-b06
What does classification accuracy measure?
- [x] The fraction of predictions that are correct
- [ ] The fraction of positive predictions that are correct
- [ ] The fraction of actual positives that are found
- [ ] The average distance between predictions and targets
> Explanation: accuracy is the number of correct predictions divided by the total number of predictions.
> Topics: scikit-learn, metrics

## [Beginner] sk-b07
Which of these scikit-learn metrics is meant for regression problems?
- [x] r2_score
- [ ] accuracy_score
- [ ] f1_score
- [ ] precision_score
> Explanation: R2 measures the proportion of target variance explained by a regression model.
> Topics: scikit-learn, metrics, regression

## [Beginner] sk-b08
What kind of algorithm is `KMeans`?
- [x] An unsupervised clustering algorithm that groups samples into a chosen number of clusters
- [ ] A supervised classifier that needs labeled data
- [ ] A regression model for continuous targets
- [ ] A method for imputing missing values
> Explanation: k-means assigns each sample to the nearest of k centroids without using labels.
> Topics: scikit-learn, clustering, machine-learning

## [Beginner] sk-b09
What is PCA mainly used for?
- [x] Reducing dimensionality by projecting data onto directions of maximum variance
- [ ] Classifying samples into categories
- [ ] Filling in missing values
- [ ] Balancing imbalanced classes
> Explanation: principal component analysis finds orthogonal components that capture as much variance as possible.
> Topics: scikit-learn, pca, machine-learning

## [Beginner] sk-b10
For a transformer like `StandardScaler`, what does `fit_transform(X)` do?
- [x] Learns the transformation parameters from `X` and then applies the transformation to `X`
- [ ] Applies a previously learned transformation without learning anything
- [ ] Fits a model and returns its predictions
- [ ] Reverses a previous transformation
> Explanation: `fit_transform` is equivalent to calling `fit` and then `transform` on the same data.
> Topics: scikit-learn, estimator-api

## [Beginner] sk-b11
How does 5-fold cross-validation work?
- [x] The data is split into 5 parts, and the model is trained on 4 parts and validated on the remaining part, rotating 5 times
- [ ] The model is trained 5 times on the full dataset and the results are averaged
- [ ] The test set is split into 5 parts for separate reports
- [ ] The model is trained for 5 epochs
> Explanation: each sample is used for validation exactly once, giving 5 scores whose average estimates performance.
> Topics: scikit-learn, cross-validation

## [Beginner] sk-b12
What does `predict_proba` return for a classifier?
- [x] Estimated probabilities for each class for each sample
- [ ] The predicted class labels
- [ ] The model's accuracy on the input
- [ ] The importance of each feature
> Explanation: `predict_proba` returns an array with one column per class containing probability estimates.
> Topics: scikit-learn, estimator-api, classification

## [Expert] sk-e01
How is precision defined for binary classification?
- [x] TP / (TP + FP)
- [ ] TP / (TP + FN)
- [ ] (TP + TN) / total
- [ ] TN / (TN + FP)
> Explanation: precision is the fraction of predicted positives that are truly positive.
> Topics: scikit-learn, metrics

## [Expert] sk-e02
How is recall defined for binary classification?
- [x] TP / (TP + FN)
- [ ] TP / (TP + FP)
- [ ] TN / (TN + FN)
- [ ] FP / (FP + TN)
> Explanation: recall is the fraction of actual positives that the model correctly identifies.
> Topics: scikit-learn, metrics

## [Expert] sk-e03
What is the F1 score?
- [x] The harmonic mean of precision and recall
- [ ] The arithmetic mean of precision and recall
- [ ] The product of precision and recall
- [ ] Accuracy weighted by class frequency
> Explanation: F1 equals 2PR/(P+R) and is high only when both precision and recall are high.
> Topics: scikit-learn, metrics

## [Expert] sk-e04
Why is wrapping a scaler and a model in a `Pipeline` important when using cross-validation?
- [x] The scaler is fit only on the training folds in each split, which prevents information from the validation fold leaking into preprocessing
- [ ] Pipelines make models train faster on GPUs
- [ ] Pipelines automatically choose the best model
- [ ] Cross-validation does not work with standalone estimators
> Explanation: a pipeline is refit as a whole on each training fold, so preprocessing statistics never see validation data.
> Topics: scikit-learn, pipelines, data-leakage

## [Expert] sk-e05
What is `ColumnTransformer` used for?
- [x] Applying different preprocessing steps to different subsets of columns and concatenating the results
- [ ] Renaming columns of a DataFrame
- [ ] Selecting the most important columns automatically
- [ ] Converting a DataFrame to a NumPy array
> Explanation: for example it can scale numeric columns and one-hot encode categorical ones in one step.
> Topics: scikit-learn, pipelines, preprocessing

## [Expert] sk-e06
In `GridSearchCV` over a pipeline with steps named `scaler` and `clf`, how do you specify a grid for the classifier's `C` parameter?
- [x] {"clf__C": [0.1, 1, 10]}
- [ ] {"C": [0.1, 1, 10]}
- [ ] {"clf.C": [0.1, 1, 10]}
- [ ] {"clf-C": [0.1, 1, 10]}
> Explanation: nested parameters are addressed with the step name and a double underscore.
> Topics: scikit-learn, gridsearchcv, pipelines

## [Expert] sk-e07
In `LogisticRegression`, what does decreasing `C` do?
- [x] Increases regularization strength, because `C` is the inverse of regularization strength
- [ ] Decreases regularization strength
- [ ] Increases the number of iterations
- [ ] Changes the classification threshold
> Explanation: smaller `C` penalizes large coefficients more strongly, producing a simpler model.
> Topics: scikit-learn, regularization

## [Expert] sk-e08
Which statement correctly contrasts Lasso and Ridge regression?
- [x] Lasso uses an L1 penalty that can set some coefficients exactly to zero, while Ridge uses an L2 penalty that shrinks them without zeroing
- [ ] Ridge uses an L1 penalty and Lasso uses an L2 penalty
- [ ] Both always produce sparse coefficients
- [ ] Neither uses regularization
> Explanation: the L1 penalty induces sparsity and acts as feature selection, unlike the L2 penalty.
> Topics: scikit-learn, regularization, regression

## [Expert] sk-e09
What does `class_weight="balanced"` do in classifiers such as `LogisticRegression`?
- [x] Weights classes inversely proportional to their frequencies so minority-class errors cost more
- [ ] Oversamples the minority class by duplicating rows
- [ ] Removes samples from the majority class
- [ ] Sets all predicted probabilities to 0.5
> Explanation: balanced weights are computed as n_samples / (n_classes * class count), adjusting the loss without resampling.
> Topics: scikit-learn, class-imbalance

## [Expert] sk-e10
What does passing `stratify=y` to `train_test_split` ensure?
- [x] Class proportions in the train and test sets match those in `y`
- [ ] The split is reproducible
- [ ] The test set contains only the minority class
- [ ] Samples are sorted by their label before splitting
> Explanation: stratification keeps label distributions consistent, which matters especially for imbalanced data.
> Topics: scikit-learn, model-evaluation, class-imbalance

## [Expert] sk-e11
What does a ROC AUC of 0.8 mean?
- [x] A randomly chosen positive sample is ranked above a randomly chosen negative sample 80% of the time
- [ ] The model is correct on 80% of samples
- [ ] 80% of predicted positives are correct
- [ ] The model finds 80% of the positives
> Explanation: ROC AUC measures ranking quality across all thresholds, with 0.5 corresponding to random ranking.
> Topics: scikit-learn, metrics

## [Expert] sk-e12
How does a random forest reduce variance compared with a single decision tree?
- [x] It averages many trees trained on bootstrap samples with random feature subsets considered at each split
- [ ] It trains trees sequentially, each fixing the previous tree's errors
- [ ] It prunes a single tree to a maximum depth of 1
- [ ] It uses linear models at the leaves
> Explanation: bagging plus feature randomness decorrelates the trees so averaging them reduces variance.
> Topics: scikit-learn, ensembles, machine-learning

## [Expert] sk-e13
How does gradient boosting build its ensemble?
- [x] It adds trees sequentially, each fit to the negative gradient of the loss of the current ensemble, scaled by a learning rate
- [ ] It trains independent trees in parallel and averages them
- [ ] It trains one deep tree and then prunes it
- [ ] It selects the single best tree from many random trees
> Explanation: each new tree corrects the remaining errors of the ensemble, and the learning rate shrinks each tree's contribution.
> Topics: scikit-learn, ensembles, machine-learning

## [Expert] sk-e14
Which of these estimators is least affected by whether features are scaled?
- [x] RandomForestClassifier
- [ ] KNeighborsClassifier
- [ ] SVC with an RBF kernel
- [ ] KMeans
> Explanation: tree splits depend on feature orderings, not distances, so monotonic rescaling does not change them.
> Topics: scikit-learn, scaling, machine-learning

## [Expert] sk-e15
When you call `cross_val_score(clf, X, y, cv=5)` with a classifier and binary labels, which splitter is used?
- [x] StratifiedKFold with 5 splits
- [ ] KFold with shuffling
- [ ] ShuffleSplit with 5 iterations
- [ ] LeaveOneOut
> Explanation: for classifiers with binary or multiclass targets an integer `cv` uses StratifiedKFold without shuffling.
> Topics: scikit-learn, cross-validation

## [Master] sk-m01
A notebook fits `StandardScaler` on the full dataset, then calls `train_test_split` and trains a model. What is the problem?
- [x] Test-set statistics leak into the preprocessing, so the evaluation can be optimistic
- [ ] StandardScaler cannot be applied before splitting
- [ ] The model will fail to converge
- [ ] Nothing, because scaling never uses data statistics
> Explanation: the scaler's mean and variance include test samples, so the test set no longer represents truly unseen data.
> Topics: scikit-learn, data-leakage

## [Master] sk-m02
On a dataset of pure random noise features, someone runs `SelectKBest` on all data and then cross-validates a classifier on the selected features, getting 75% accuracy on a balanced binary task. What explains this?
- [x] Feature selection used the labels of all samples, including validation folds, leaking information and inflating the score
- [ ] SelectKBest found genuinely predictive features in the noise
- [ ] Cross-validation always overestimates by about 25 percentage points
- [ ] The classifier memorized the random_state
> Explanation: supervised selection must happen inside each training fold, for example by placing it in a Pipeline.
> Topics: scikit-learn, data-leakage, cross-validation

## [Master] sk-m03
A fraud dataset has 1% positives and a model reports 99% accuracy. What is the most important concern?
- [x] Predicting every sample as negative also gives 99% accuracy, so precision, recall or PR AUC are needed to judge the model
- [ ] 99% accuracy proves the model is excellent
- [ ] Accuracy cannot be computed for imbalanced data
- [ ] The model must be overfitting because accuracy is above 95%
> Explanation: with heavy class imbalance accuracy is dominated by the majority class and hides poor minority-class performance.
> Topics: scikit-learn, class-imbalance, metrics

## [Master] sk-m04
A regression model gets an R2 of -0.3 on the test set. What does this mean?
- [x] The model predicts worse than a constant model that always predicts the mean of the test targets
- [ ] This is impossible, so there must be a bug in r2_score
- [ ] The model explains 30% of the variance in the opposite direction
- [ ] The model is overfitting by exactly 30%
> Explanation: R2 is 1 minus the ratio of residual to total sum of squares, which becomes negative when the model's errors exceed the variance around the mean.
> Topics: scikit-learn, metrics, regression

## [Master] sk-m05
A model has 30% training error and 31% validation error, while the achievable error is about 5%. What is the most appropriate next step?
- [x] Increase model capacity or reduce regularization, since the model has high bias
- [ ] Collect more training data, since the model has high variance
- [ ] Increase regularization strength
- [ ] Remove features to simplify the model
> Explanation: high training error close to validation error indicates underfitting, which more data alone does not fix.
> Topics: scikit-learn, bias-variance, machine-learning

## [Master] sk-m06
A learning curve shows 2% training error and 20% validation error, with the gap shrinking as more training samples are added. What does this indicate?
- [x] High variance, so more data or stronger regularization should help
- [ ] High bias, so a more complex model is needed
- [ ] Data leakage between training and validation sets
- [ ] The validation metric is computed incorrectly
> Explanation: a large train-validation gap that narrows with more data is the signature of overfitting.
> Topics: scikit-learn, bias-variance, overfitting

## [Master] sk-m07
Why is `GridSearchCV.best_score_` typically an optimistic estimate of performance on new data?
- [x] It is the maximum over many configurations evaluated on the same folds, so selection bias inflates it, and nested CV or a separate test set is needed
- [ ] It is computed on the training folds instead of the validation folds
- [ ] It ignores the last fold of cross-validation
- [ ] It is computed after refitting on the full dataset
> Explanation: choosing the best of many noisy scores favors configurations that got lucky on those particular splits.
> Topics: scikit-learn, gridsearchcv, cross-validation

## [Master] sk-m08
KMeans with `n_clusters=2` performs poorly on data forming two concentric rings. Why?
- [x] KMeans partitions space into convex regions around centroids, so it cannot separate nested non-convex clusters
- [ ] KMeans requires more than two clusters
- [ ] The rings must be one-hot encoded first
- [ ] KMeans only works on one-dimensional data
> Explanation: k-means minimizes within-cluster squared distance to centroids, which suits roughly spherical clusters rather than rings.
> Topics: scikit-learn, clustering, machine-learning

## [Master] sk-m09
You run PCA on unscaled data where one feature is measured in grams with values in the thousands and others are in the range 0 to 1. What happens?
- [x] The first component is dominated by the large-scale feature because PCA centers the data but does not scale it
- [ ] PCA automatically standardizes features, so scale does not matter
- [ ] PCA raises an error for features with different scales
- [ ] The large-scale feature is ignored
> Explanation: PCA maximizes variance, and unscaled features with large numeric ranges have far more variance, so standardization is usually needed first.
> Topics: scikit-learn, pca, scaling

## [Master] sk-m10
A deployed pipeline uses `OneHotEncoder(handle_unknown="ignore")` and receives a category never seen during fit. What happens?
- [x] The sample is encoded with all zeros for that feature's one-hot columns
- [ ] An error is raised
- [ ] The unseen category is mapped to the most frequent category
- [ ] A new column is added for the new category
> Explanation: with `handle_unknown="ignore"` unknown categories produce all-zero indicators, whereas the default `"error"` raises.
> Topics: scikit-learn, encoding, preprocessing

## [Master] sk-m11
You evaluate a stock-price forecaster with `KFold(n_splits=5, shuffle=True)` and get great scores that do not hold in production. What is the most likely cause?
- [x] Shuffled folds let the model train on future data to predict the past, so `TimeSeriesSplit` should be used
- [ ] KFold should use 10 splits for time series
- [ ] Shuffling reduces the training set size
- [ ] Time series models cannot be cross-validated
> Explanation: temporal data requires splits where validation samples always come after training samples.
> Topics: scikit-learn, cross-validation, data-leakage

## [Master] sk-m12
A medical dataset has several scans per patient. Random cross-validation scores are much higher than results on new patients. What should you use?
- [x] GroupKFold with patient IDs as groups, so no patient appears in both training and validation folds
- [ ] StratifiedKFold on the diagnosis label
- [ ] More folds with plain KFold
- [ ] A larger random_state value
> Explanation: correlated samples from the same patient in both train and validation leak identity information and inflate scores.
> Topics: scikit-learn, cross-validation, data-leakage

## [Master] sk-m13
A trained binary LogisticRegression has good ranking quality but recall is too low. How can you increase recall without retraining?
- [x] Classify as positive when `predict_proba` for the positive class exceeds a threshold lower than 0.5
- [ ] Raise the decision threshold above 0.5
- [ ] Call `predict` with a larger `random_state`
- [ ] Remove the intercept from the fitted model
> Explanation: lowering the threshold labels more samples positive, trading precision for recall.
> Topics: scikit-learn, metrics, classification

## [Master] sk-m14
Someone computes `roc_auc_score(y_test, model.predict(X_test))` for a binary classifier. What is wrong?
- [x] Hard 0/1 predictions reduce the ROC curve to a single threshold, so scores from `predict_proba` or `decision_function` should be passed
- [ ] roc_auc_score only accepts multiclass labels
- [ ] The arguments must be in the reverse order
- [ ] Nothing, because AUC is identical for labels and scores
> Explanation: ROC AUC evaluates ranking across all thresholds, which requires continuous scores rather than predicted labels.
> Topics: scikit-learn, metrics

## [Master] sk-m15
The same script gives different cross-validation scores on every run. It uses `KFold(n_splits=5, shuffle=True)` and a `RandomForestClassifier()`. What is the fix for reproducibility?
- [x] Set `random_state` on both the KFold splitter and the random forest
- [ ] Set `shuffle=True` on the random forest
- [ ] Increase `n_splits` to 10
- [ ] Use `n_jobs=1` and nothing else
> Explanation: both shuffled splitting and bootstrap sampling with feature subsampling depend on random seeds.
> Topics: scikit-learn, reproducibility, cross-validation

## [Master] sk-m16
In gradient boosting, if you decrease `learning_rate` from 0.1 to 0.01, what usually needs to change to reach similar training performance?
- [x] The number of estimators must increase substantially
- [ ] The number of estimators should decrease
- [ ] The maximum tree depth must be set to 1
- [ ] Nothing, because learning rate only affects training speed
> Explanation: shrinkage reduces each tree's contribution, so more boosting rounds are needed, often with early stopping to choose how many.
> Topics: scikit-learn, ensembles, gradient-boosting

## [Master] sk-m17
Why can the impurity-based `feature_importances_` of a random forest be misleading?
- [x] They are computed on training data and are biased toward high-cardinality features, so `permutation_importance` on held-out data is often more reliable
- [ ] They always sum to the number of features
- [ ] They are only available for regression forests
- [ ] They measure correlation with the target rather than use in splits
> Explanation: features with many unique values offer more split points and can appear important even when they are noise.
> Topics: scikit-learn, ensembles, model-interpretation

## [Master] sk-m18
Applying `StandardScaler()` to a large scipy sparse matrix raises an error about centering. What is the appropriate fix?
- [x] Use `StandardScaler(with_mean=False)` or `MaxAbsScaler`, since centering would destroy sparsity
- [ ] Convert the matrix to dense with `.toarray()` in all cases
- [ ] Use `OneHotEncoder` instead of a scaler
- [ ] Set `copy=False` on the scaler
> Explanation: subtracting the mean turns zeros into nonzeros, so scikit-learn refuses to center sparse input.
> Topics: scikit-learn, scaling, preprocessing
