import ExpensePredictor from './models/expense-predictor.js';
import CategoryClassifier from './models/category-classifier.js';
import AnomalyDetector from './models/anomaly-detector.js';
import BudgetRecommender from './models/budget-recommender.js';

/**
 * ML Service - Orchestrates all ML models for financial insights
 */
class MLService {
    constructor() {
        this.expensePredictor = new ExpensePredictor();
        this.categoryClassifier = new CategoryClassifier();
        this.anomalyDetector = new AnomalyDetector();
        this.budgetRecommender = new BudgetRecommender();
        this.isTrained = false;
    }

    /**
     * Train all models on historical data
     * @param {Array} transactions - Historical transaction data
     */
    trainModels(transactions) {
        console.log('🤖 Training ML models...');
        console.log(`Processing ${transactions.length} transactions`);

        try {
            // Train expense predictor
            const { features, labels } = this.expensePredictor.prepareData(transactions);
            if (features.length > 0) {
                this.expensePredictor.train(features, labels);
                console.log('✅ Expense Predictor trained');
            }

            // Train category classifier
            if (transactions.length > 5) {
                this.categoryClassifier.train(transactions);
                console.log('✅ Category Classifier trained');
            }

            // Train anomaly detector
            if (transactions.length > 10) {
                this.anomalyDetector.train(transactions);
                console.log('✅ Anomaly Detector trained');
            }

            // Train budget recommender
            if (transactions.length > 20) {
                this.budgetRecommender.train(transactions);
                console.log('✅ Budget Recommender trained');
            }

            this.isTrained = true;
            console.log('🎉 All ML models trained successfully!');

            return {
                success: true,
                message: 'ML models trained successfully',
                modelsInfo: {
                    expensePredictor: this.expensePredictor.getStats(transactions),
                    categoryClassifier: this.categoryClassifier.getStats(),
                    anomalyDetector: this.anomalyDetector.getStats(),
                    budgetRecommender: this.budgetRecommender.getStats()
                }
            };
        } catch (error) {
            console.error('❌ Error training models:', error);
            return {
                success: false,
                message: 'Error training ML models',
                error: error.message
            };
        }
    }

    /**
     * Predict future expenses
     * @param {number} daysAhead - Number of days to predict
     * @param {Array} transactions - Historical transactions
     * @returns {Object} - Predictions
     */
    predictExpenses(daysAhead = 7, transactions = []) {
        if (!this.isTrained) {
            return {
                success: false,
                message: 'Models not trained yet'
            };
        }

        try {
            const predictions = this.expensePredictor.predictFuture(daysAhead, transactions);

            return {
                success: true,
                predictions,
                summary: {
                    totalPredicted: predictions.reduce((sum, p) => sum + p.predictedAmount, 0),
                    avgDaily: predictions.reduce((sum, p) => sum + p.predictedAmount, 0) / predictions.length,
                    period: `Next ${daysAhead} days`
                }
            };
        } catch (error) {
            return {
                success: false,
                message: 'Error predicting expenses',
                error: error.message
            };
        }
    }

    /**
     * Suggest category for a transaction
     * @param {string} description - Transaction description
     * @param {number} amount - Transaction amount
     * @param {Array} transactions - Historical transactions
     * @returns {Object} - Category suggestion
     */
    suggestCategory(description, amount, transactions = []) {
        if (!this.isTrained) {
            return {
                success: false,
                message: 'Models not trained yet'
            };
        }

        try {
            const textPrediction = this.categoryClassifier.predict(description);
            const amountSuggestions = this.categoryClassifier.suggestCategoriesByAmount(amount, transactions);

            return {
                success: true,
                primary: textPrediction,
                alternatives: amountSuggestions,
                recommendation: textPrediction.category
            };
        } catch (error) {
            return {
                success: false,
                message: 'Error suggesting category',
                error: error.message
            };
        }
    }

    /**
     * Check if a transaction is anomalous
     * @param {Object} transaction - Transaction to check
     * @param {Array} recentTransactions - Recent transaction history
     * @returns {Object} - Anomaly detection result
     */
    checkAnomaly(transaction, recentTransactions = []) {
        if (!this.isTrained) {
            return {
                success: false,
                message: 'Models not trained yet'
            };
        }

        try {
            const result = this.anomalyDetector.detectAnomaly(transaction, recentTransactions);

            return {
                success: true,
                ...result
            };
        } catch (error) {
            return {
                success: false,
                message: 'Error detecting anomaly',
                error: error.message
            };
        }
    }

    /**
     * Get spending insights
     * @param {Array} transactions - Transaction history
     * @param {number} days - Number of days to analyze
     * @returns {Object} - Spending insights
     */
    getInsights(transactions, days = 30) {
        if (!this.isTrained) {
            return {
                success: false,
                message: 'Models not trained yet'
            };
        }

        try {
            const insights = this.anomalyDetector.getSpendingInsights(transactions, days);

            return {
                success: true,
                insights
            };
        } catch (error) {
            return {
                success: false,
                message: 'Error generating insights',
                error: error.message
            };
        }
    }

    /**
     * Get budget recommendations
     * @param {string} strategy - Budget strategy ('conservative' | 'moderate' | 'flexible')
     * @param {Array} recentTransactions - Recent transactions for personalized recommendations
     * @returns {Object} - Budget recommendations
     */
    getBudgetRecommendations(strategy = 'moderate', recentTransactions = []) {
        if (!this.isTrained) {
            return {
                success: false,
                message: 'Models not trained yet'
            };
        }

        try {
            const currentMonth = new Date().getMonth();
            const monthlyBudget = this.budgetRecommender.recommendMonthlyBudget(strategy, currentMonth);
            const personalizedRecs = this.budgetRecommender.getPersonalizedRecommendations(recentTransactions);

            return {
                success: true,
                monthlyBudget,
                personalizedRecommendations: personalizedRecs.recommendations,
                summary: {
                    totalBudget: monthlyBudget.totalBudget,
                    savingsGoal: monthlyBudget.savingsRecommendation.amount,
                    categoryCount: Object.keys(monthlyBudget.categoryBudgets).length
                }
            };
        } catch (error) {
            return {
                success: false,
                message: 'Error generating budget recommendations',
                error: error.message
            };
        }
    }

    /**
     * Get comprehensive financial analysis
     * @param {Array} transactions - All transactions
     * @param {number} userId - User ID
     * @returns {Object} - Comprehensive analysis
     */
    async getComprehensiveAnalysis(transactions, userId = null) {
        if (!this.isTrained) {
            // Auto-train if needed
            const trainResult = this.trainModels(transactions);
            if (!trainResult.success) {
                return trainResult;
            }
        }

        try {
            // Get predictions
            const predictions = this.predictExpenses(7, transactions);

            // Get insights
            const insights = this.getInsights(transactions, 30);

            // Get budget recommendations
            const budgetRecs = this.getBudgetRecommendations('moderate', transactions);

            // Recent anomalies
            const recentAnomalies = [];
            const last30Transactions = transactions
                .filter(t => {
                    const daysDiff = (Date.now() - new Date(t.date).getTime()) / (1000 * 60 * 60 * 24);
                    return daysDiff <= 30;
                })
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            last30Transactions.slice(0, 10).forEach(transaction => {
                const anomalyCheck = this.checkAnomaly(transaction, transactions);
                if (anomalyCheck.isAnomaly && anomalyCheck.anomalyScore > 40) {
                    recentAnomalies.push({
                        transaction: {
                            description: transaction.description,
                            amount: transaction.amount,
                            category: transaction.category,
                            date: transaction.date
                        },
                        ...anomalyCheck
                    });
                }
            });

            return {
                success: true,
                userId,
                generatedAt: new Date().toISOString(),
                predictions: predictions.success ? predictions : null,
                insights: insights.success ? insights.insights : null,
                budgetRecommendations: budgetRecs.success ? budgetRecs : null,
                anomalies: recentAnomalies,
                modelStats: {
                    expensePredictor: this.expensePredictor.getStats(transactions),
                    categoryClassifier: this.categoryClassifier.getStats(),
                    anomalyDetector: this.anomalyDetector.getStats(),
                    budgetRecommender: this.budgetRecommender.getStats()
                }
            };
        } catch (error) {
            return {
                success: false,
                message: 'Error generating comprehensive analysis',
                error: error.message
            };
        }
    }

    /**
     * Export models for persistence
     * @returns {Object} - Serialized models
     */
    exportModels() {
        return {
            categoryClassifier: this.categoryClassifier.exportModel(),
            timestamp: new Date().toISOString()
        };
    }

    /**
     * Import models from saved state
     * @param {Object} modelsData - Saved models
     */
    importModels(modelsData) {
        if (modelsData.categoryClassifier) {
            this.categoryClassifier.importModel(modelsData.categoryClassifier);
        }
    }

    /**
     * Get service status
     * @returns {Object} - Service status
     */
    getStatus() {
        return {
            trained: this.isTrained,
            models: {
                expensePredictor: { ready: !!this.expensePredictor.weights },
                categoryClassifier: { ready: this.categoryClassifier.trained },
                anomalyDetector: { ready: Object.keys(this.anomalyDetector.categoryBaselines).length > 0 },
                budgetRecommender: { ready: Object.keys(this.budgetRecommender.categoryAverages).length > 0 }
            }
        };
    }
}

// Singleton instance
const mlService = new MLService();

export default mlService;
