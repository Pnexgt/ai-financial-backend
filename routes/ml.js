import express from 'express';
import mlService from '../ml/ml-service.js';

const router = express.Router();

/**
 * POST /api/ml/train
 * Train ML models with user's transaction data
 */
router.post('/train', async (req, res) => {
    try {
        const { transactions } = req.body;

        if (!transactions || !Array.isArray(transactions)) {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'transactions array is required'
            });
        }

        if (transactions.length < 5) {
            return res.status(400).json({
                error: 'Insufficient data',
                message: 'At least 5 transactions required for training'
            });
        }

        const result = mlService.trainModels(transactions);

        res.json(result);
    } catch (error) {
        console.error('Error training models:', error);
        res.status(500).json({
            error: 'Training failed',
            message: error.message
        });
    }
});

/**
 * POST /api/ml/predict-expenses
 * Predict future expenses
 */
router.post('/predict-expenses', async (req, res) => {
    try {
        const { transactions, daysAhead = 7 } = req.body;

        if (!transactions || !Array.isArray(transactions)) {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'transactions array is required'
            });
        }

        console.log(`\n📈 Prediction Request: ${transactions.length} transactions, ${daysAhead} days ahead`);
        console.log('Sample transaction:', JSON.stringify(transactions[0], null, 2));

        const result = mlService.predictExpenses(daysAhead, transactions);

        res.json(result);
    } catch (error) {
        console.error('Error predicting expenses:', error);
        res.status(500).json({
            error: 'Prediction failed',
            message: error.message
        });
    }
});

/**
 * POST /api/ml/suggest-category
 * Suggest category for a transaction
 */
router.post('/suggest-category', async (req, res) => {
    try {
        const { description, amount, transactions } = req.body;

        if (!description || amount === undefined) {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'description and amount are required'
            });
        }

        const result = mlService.suggestCategory(description, amount, transactions || []);

        res.json(result);
    } catch (error) {
        console.error('Error suggesting category:', error);
        res.status(500).json({
            error: 'Category suggestion failed',
            message: error.message
        });
    }
});

/**
 * POST /api/ml/check-anomaly
 * Check if a transaction is anomalous
 */
router.post('/check-anomaly', async (req, res) => {
    try {
        const { transaction, recentTransactions } = req.body;

        if (!transaction) {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'transaction object is required'
            });
        }

        const result = mlService.checkAnomaly(transaction, recentTransactions || []);

        res.json(result);
    } catch (error) {
        console.error('Error checking anomaly:', error);
        res.status(500).json({
            error: 'Anomaly check failed',
            message: error.message
        });
    }
});

/**
 * POST /api/ml/insights
 * Get spending insights
 */
router.post('/insights', async (req, res) => {
    try {
        const { transactions, days = 30 } = req.body;

        if (!transactions || !Array.isArray(transactions)) {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'transactions array is required'
            });
        }

        const result = mlService.getInsights(transactions, days);

        res.json(result);
    } catch (error) {
        console.error('Error generating insights:', error);
        res.status(500).json({
            error: 'Insights generation failed',
            message: error.message
        });
    }
});

/**
 * POST /api/ml/budget-recommendations
 * Get budget recommendations
 */
router.post('/budget-recommendations', async (req, res) => {
    try {
        const { strategy = 'moderate', recentTransactions = [] } = req.body;

        const validStrategies = ['conservative', 'moderate', 'flexible'];
        if (!validStrategies.includes(strategy)) {
            return res.status(400).json({
                error: 'Invalid strategy',
                message: `strategy must be one of: ${validStrategies.join(', ')}`
            });
        }

        const result = mlService.getBudgetRecommendations(strategy, recentTransactions);

        res.json(result);
    } catch (error) {
        console.error('Error generating budget recommendations:', error);
        res.status(500).json({
            error: 'Budget recommendations failed',
            message: error.message
        });
    }
});

/**
 * POST /api/ml/comprehensive-analysis
 * Get comprehensive financial analysis
 */
router.post('/comprehensive-analysis', async (req, res) => {
    try {
        const { transactions, userId } = req.body;

        if (!transactions || !Array.isArray(transactions)) {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'transactions array is required'
            });
        }

        const result = await mlService.getComprehensiveAnalysis(transactions, userId);

        res.json(result);
    } catch (error) {
        console.error('Error generating comprehensive analysis:', error);
        res.status(500).json({
            error: 'Comprehensive analysis failed',
            message: error.message
        });
    }
});

/**
 * GET /api/ml/status
 * Get ML service status
 */
router.get('/status', (req, res) => {
    try {
        const status = mlService.getStatus();
        res.json(status);
    } catch (error) {
        console.error('Error getting status:', error);
        res.status(500).json({
            error: 'Status check failed',
            message: error.message
        });
    }
});

/**
 * GET /api/ml/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'ML service is running',
        timestamp: new Date().toISOString()
    });
});

export default router;
