/**
 * Anomaly Detector
 * Detects unusual spending patterns using statistical methods
 */

class AnomalyDetector {
    constructor() {
        this.categoryBaselines = {}; // { category: { mean, stdDev, transactions } }
        this.globalBaseline = { mean: 0, stdDev: 0 };
        this.threshold = 2.5; // Number of standard deviations for anomaly
    }

    /**
     * Calculate mean and standard deviation
     * @param {Array} values - Array of numbers
     * @returns {Object} - Mean and standard deviation
     */
    calculateStats(values) {
        if (values.length === 0) {
            return { mean: 0, stdDev: 0 };
        }

        const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
        const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
        const stdDev = Math.sqrt(variance);

        return { mean, stdDev };
    }

    /**
     * Train the anomaly detector on historical data
     * @param {Array} transactions - Historical transactions
     */
    train(transactions) {
        this.categoryBaselines = {};

        // Group transactions by category
        const categoryTransactions = {};
        const allAmounts = [];

        transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                const amount = Math.abs(parseFloat(t.amount));
                allAmounts.push(amount);

                if (!categoryTransactions[t.category]) {
                    categoryTransactions[t.category] = [];
                }
                categoryTransactions[t.category].push(amount);
            });

        // Calculate baseline for each category
        Object.entries(categoryTransactions).forEach(([category, amounts]) => {
            const stats = this.calculateStats(amounts);

            // Also store frequency information
            const dates = transactions
                .filter(t => t.category === category)
                .map(t => new Date(t.date).getTime());

            const sortedDates = dates.sort((a, b) => a - b);
            const intervals = [];
            for (let i = 1; i < sortedDates.length; i++) {
                intervals.push((sortedDates[i] - sortedDates[i - 1]) / (1000 * 60 * 60 * 24)); // days
            }

            const frequencyStats = this.calculateStats(intervals);

            this.categoryBaselines[category] = {
                mean: stats.mean,
                stdDev: stats.stdDev,
                count: amounts.length,
                min: Math.min(...amounts),
                max: Math.max(...amounts),
                avgFrequency: frequencyStats.mean, // average days between transactions
                frequencyStdDev: frequencyStats.stdDev
            };
        });

        // Calculate global baseline
        this.globalBaseline = this.calculateStats(allAmounts);

        console.log('Anomaly detector trained on', transactions.length, 'transactions');
        console.log('Categories analyzed:', Object.keys(this.categoryBaselines).length);
    }

    /**
     * Detect if a transaction is anomalous
     * @param {Object} transaction - Transaction to check
     * @param {Array} recentTransactions - Recent transactions for context
     * @returns {Object} - Anomaly detection result
     */
    detectAnomaly(transaction, recentTransactions = []) {
        const amount = Math.abs(parseFloat(transaction.amount));
        const category = transaction.category;
        const anomalies = [];
        let overallScore = 0;

        // Check 1: Amount anomaly within category
        if (this.categoryBaselines[category]) {
            const baseline = this.categoryBaselines[category];
            const zScore = Math.abs((amount - baseline.mean) / (baseline.stdDev || 1));

            if (zScore > this.threshold) {
                const isHigher = amount > baseline.mean;
                anomalies.push({
                    type: 'amount',
                    severity: Math.min(10, Math.round(zScore)),
                    message: `Amount is ${isHigher ? 'unusually high' : 'unusually low'} for ${category}`,
                    details: {
                        amount,
                        average: Math.round(baseline.mean * 100) / 100,
                        difference: Math.round((amount - baseline.mean) * 100) / 100,
                        percentDiff: Math.round(((amount - baseline.mean) / baseline.mean) * 100)
                    }
                });
                overallScore += zScore * 10;
            }
        }

        // Check 2: Unusual spending frequency
        if (this.categoryBaselines[category] && recentTransactions.length > 0) {
            const categoryRecentTransactions = recentTransactions
                .filter(t => t.category === category)
                .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

            if (categoryRecentTransactions.length >= 2) {
                const lastTransaction = categoryRecentTransactions[0];
                const daysSinceLastTransaction =
                    (new Date(transaction.date).getTime() - new Date(lastTransaction.date).getTime())
                    / (1000 * 60 * 60 * 24);

                const baseline = this.categoryBaselines[category];
                const frequencyZScore = Math.abs(
                    (daysSinceLastTransaction - baseline.avgFrequency) / (baseline.frequencyStdDev || 1)
                );

                if (frequencyZScore > this.threshold && daysSinceLastTransaction < baseline.avgFrequency * 0.5) {
                    anomalies.push({
                        type: 'frequency',
                        severity: Math.min(10, Math.round(frequencyZScore)),
                        message: `Unusual frequency for ${category} transactions`,
                        details: {
                            daysSinceLast: Math.round(daysSinceLastTransaction * 10) / 10,
                            typicalInterval: Math.round(baseline.avgFrequency * 10) / 10
                        }
                    });
                    overallScore += frequencyZScore * 5;
                }
            }
        }

        // Check 3: Burst detection - multiple transactions in short time
        if (recentTransactions.length > 0) {
            const oneDayAgo = new Date(transaction.date).getTime() - (24 * 60 * 60 * 1000);
            const recentCount = recentTransactions.filter(t =>
                new Date(t.date).getTime() > oneDayAgo
            ).length;

            if (recentCount > 5) {
                anomalies.push({
                    type: 'burst',
                    severity: Math.min(10, recentCount - 5),
                    message: 'High number of recent transactions detected',
                    details: {
                        transactionsInLast24h: recentCount
                    }
                });
                overallScore += (recentCount - 5) * 3;
            }
        }

        // Check 4: Unusual category for this user
        const categoryFrequency = this.categoryBaselines[category]?.count || 0;
        const totalTransactions = Object.values(this.categoryBaselines)
            .reduce((sum, baseline) => sum + baseline.count, 0);

        if (totalTransactions > 10 && categoryFrequency < totalTransactions * 0.05) {
            anomalies.push({
                type: 'rare_category',
                severity: 5,
                message: `${category} is rarely used`,
                details: {
                    categoryUsage: categoryFrequency,
                    totalTransactions
                }
            });
            overallScore += 15;
        }

        return {
            isAnomaly: anomalies.length > 0,
            anomalyScore: Math.min(100, Math.round(overallScore)),
            anomalies,
            riskLevel: this.getRiskLevel(overallScore)
        };
    }

    /**
     * Get risk level based on anomaly score
     * @param {number} score - Anomaly score
     * @returns {string} - Risk level
     */
    getRiskLevel(score) {
        if (score < 20) return 'low';
        if (score < 50) return 'medium';
        if (score < 80) return 'high';
        return 'critical';
    }

    /**
     * Get spending insights
     * @param {Array} transactions - Transaction history
     * @param {number} days - Number of days to analyze
     * @returns {Object} - Spending insights
     */
    getSpendingInsights(transactions, days = 30) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        const recentTransactions = transactions.filter(t =>
            new Date(t.date) >= cutoffDate && t.type === 'expense'
        );

        const totalSpent = recentTransactions.reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);
        const avgDailySpending = totalSpent / days;

        // Category breakdown
        const categorySpending = {};
        recentTransactions.forEach(t => {
            categorySpending[t.category] = (categorySpending[t.category] || 0) + Math.abs(parseFloat(t.amount));
        });

        const topCategories = Object.entries(categorySpending)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([category, amount]) => ({
                category,
                amount: Math.round(amount * 100) / 100,
                percentage: Math.round((amount / totalSpent) * 100)
            }));

        // Trend analysis
        const firstHalfSpending = recentTransactions
            .filter(t => new Date(t.date) < new Date(cutoffDate.getTime() + (days / 2 * 24 * 60 * 60 * 1000)))
            .reduce((sum, t) => sum + Math.abs(parseFloat(t.amount)), 0);

        const secondHalfSpending = totalSpent - firstHalfSpending;
        const trend = secondHalfSpending > firstHalfSpending ? 'increasing' : 'decreasing';
        const trendPercentage = Math.round(Math.abs((secondHalfSpending - firstHalfSpending) / firstHalfSpending) * 100);

        return {
            period: `Last ${days} days`,
            totalSpent: Math.round(totalSpent * 100) / 100,
            avgDailySpending: Math.round(avgDailySpending * 100) / 100,
            transactionCount: recentTransactions.length,
            topCategories,
            trend,
            trendPercentage,
            comparedToBaseline: this.globalBaseline.mean > 0
                ? Math.round((avgDailySpending / this.globalBaseline.mean - 1) * 100)
                : 0
        };
    }

    /**
     * Get model statistics
     * @returns {Object} - Model statistics
     */
    getStats() {
        return {
            categoriesTracked: Object.keys(this.categoryBaselines).length,
            categoryBaselines: this.categoryBaselines,
            globalMean: Math.round(this.globalBaseline.mean * 100) / 100,
            globalStdDev: Math.round(this.globalBaseline.stdDev * 100) / 100,
            threshold: this.threshold
        };
    }
}

export default AnomalyDetector;
