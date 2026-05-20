/**
 * Transaction Category Classifier
 * Uses Naive Bayes classification to categorize transactions
 */

class CategoryClassifier {
    constructor() {
        this.vocabulary = new Set();
        this.categoryWordCounts = {}; // { category: { word: count } }
        this.categoryCounts = {}; // { category: totalCount }
        this.totalDocuments = 0;
        this.trained = false;
    }

    /**
     * Tokenize description into words
     * @param {string} text - Transaction description
     * @returns {Array} - Array of words
     */
    tokenize(text) {
        return text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 2); // Remove very short words
    }

    /**
     * Train the classifier on historical transactions
     * @param {Array} transactions - Array of transaction objects
     */
    train(transactions) {
        this.vocabulary = new Set();
        this.categoryWordCounts = {};
        this.categoryCounts = {};
        this.totalDocuments = 0;

        // Count word frequencies per category
        transactions.forEach(transaction => {
            const { description, category } = transaction;
            const words = this.tokenize(description);

            if (!this.categoryWordCounts[category]) {
                this.categoryWordCounts[category] = {};
                this.categoryCounts[category] = 0;
            }

            this.categoryCounts[category]++;
            this.totalDocuments++;

            words.forEach(word => {
                this.vocabulary.add(word);
                this.categoryWordCounts[category][word] =
                    (this.categoryWordCounts[category][word] || 0) + 1;
            });
        });

        this.trained = true;
        console.log(`Trained on ${this.totalDocuments} transactions`);
        console.log(`Vocabulary size: ${this.vocabulary.size}`);
        console.log(`Categories: ${Object.keys(this.categoryCounts).join(', ')}`);
    }

    /**
     * Calculate log probability of a word given a category
     * Uses Laplace smoothing to handle unseen words
     * @param {string} word - Word to calculate probability for
     * @param {string} category - Category
     * @returns {number} - Log probability
     */
    wordLogProbability(word, category) {
        const wordCount = this.categoryWordCounts[category]?.[word] || 0;
        const totalWordsInCategory = Object.values(this.categoryWordCounts[category] || {})
            .reduce((sum, count) => sum + count, 0);

        // Laplace smoothing
        const probability = (wordCount + 1) / (totalWordsInCategory + this.vocabulary.size);
        return Math.log(probability);
    }

    /**
     * Predict category for a transaction description
     * @param {string} description - Transaction description
     * @returns {Object} - Prediction with category and confidence
     */
    predict(description) {
        if (!this.trained) {
            return { category: 'other', confidence: 0, probabilities: {} };
        }

        const words = this.tokenize(description);
        const categoryScores = {};

        // Calculate score for each category
        Object.keys(this.categoryCounts).forEach(category => {
            // Prior probability (log)
            let score = Math.log(this.categoryCounts[category] / this.totalDocuments);

            // Add word probabilities
            words.forEach(word => {
                score += this.wordLogProbability(word, category);
            });

            categoryScores[category] = score;
        });

        // Find category with highest score
        const sortedCategories = Object.entries(categoryScores)
            .sort((a, b) => b[1] - a[1]);

        if (sortedCategories.length === 0) {
            return { category: 'other', confidence: 0, probabilities: {} };
        }

        const [predictedCategory, maxScore] = sortedCategories[0];

        // Convert log probabilities to probabilities (softmax)
        const expScores = Object.entries(categoryScores).map(([cat, score]) =>
            [cat, Math.exp(score)]
        );
        const sumExpScores = expScores.reduce((sum, [, score]) => sum + score, 0);

        const probabilities = {};
        expScores.forEach(([cat, score]) => {
            probabilities[cat] = Math.round((score / sumExpScores) * 100);
        });

        return {
            category: predictedCategory,
            confidence: probabilities[predictedCategory],
            probabilities: probabilities
        };
    }

    /**
     * Get category suggestions based on amount patterns
     * @param {number} amount - Transaction amount
     * @param {Array} transactions - Historical transactions
     * @returns {Array} - Suggested categories
     */
    suggestCategoriesByAmount(amount, transactions) {
        const categoryAmountRanges = {};

        transactions.forEach(t => {
            if (!categoryAmountRanges[t.category]) {
                categoryAmountRanges[t.category] = [];
            }
            categoryAmountRanges[t.category].push(Math.abs(parseFloat(t.amount)));
        });

        // Calculate mean and std dev for each category
        const suggestions = Object.entries(categoryAmountRanges)
            .map(([category, amounts]) => {
                const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
                const variance = amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;
                const stdDev = Math.sqrt(variance);

                // Calculate how likely this amount is for this category
                const zScore = Math.abs((amount - mean) / (stdDev || 1));
                const similarity = Math.exp(-zScore); // Higher for amounts closer to mean

                return {
                    category,
                    similarity: Math.round(similarity * 100),
                    avgAmount: Math.round(mean * 100) / 100
                };
            })
            .sort((a, b) => b.similarity - a.similarity)
            .slice(0, 3);

        return suggestions;
    }

    /**
     * Get model statistics
     * @returns {Object} - Model statistics
     */
    getStats() {
        return {
            trained: this.trained,
            totalDocuments: this.totalDocuments,
            vocabularySize: this.vocabulary.size,
            categories: Object.keys(this.categoryCounts),
            categoryCounts: this.categoryCounts
        };
    }

    /**
     * Export model for saving
     * @returns {Object} - Model state
     */
    exportModel() {
        return {
            vocabulary: Array.from(this.vocabulary),
            categoryWordCounts: this.categoryWordCounts,
            categoryCounts: this.categoryCounts,
            totalDocuments: this.totalDocuments,
            trained: this.trained
        };
    }

    /**
     * Import model from saved state
     * @param {Object} modelState - Saved model state
     */
    importModel(modelState) {
        this.vocabulary = new Set(modelState.vocabulary);
        this.categoryWordCounts = modelState.categoryWordCounts;
        this.categoryCounts = modelState.categoryCounts;
        this.totalDocuments = modelState.totalDocuments;
        this.trained = modelState.trained;
    }
}

export default CategoryClassifier;
