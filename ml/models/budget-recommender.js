/**
 * Budget Recommendation Engine
 * Provides intelligent budget recommendations based on spending patterns
 */

class BudgetRecommender {
    constructor() {
        this.categoryAverages = {};
        this.seasonalPatterns = {};
        this.incomeStats = { mean: 0, stdDev: 0 };
    }

    /**
     * Train the recommender on historical data
     * @param {Array} transactions - Historical transactions
     */
    train(transactions) {
        // Calculate category spending patterns
        const categorySpending = {};
        const monthlyIncome = [];
        const monthlySpending = {};

        transactions.forEach(t => {
            const amount = Math.abs(parseFloat(t.amount));
            const date = new Date(t.date);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

            if (t.type === 'income') {
                monthlyIncome.push(amount);
            } else {
                // Category spending
                if (!categorySpending[t.category]) {
                    categorySpending[t.category] = [];
                }
                categorySpending[t.category].push(amount);

                // Monthly spending
                if (!monthlySpending[monthKey]) {
                    monthlySpending[monthKey] = 0;
                }
                monthlySpending[monthKey] += amount;
            }
        });

        // Calculate category averages
        this.categoryAverages = {};
        Object.entries(categorySpending).forEach(([category, amounts]) => {
            const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
            const variance = amounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / amounts.length;
            const stdDev = Math.sqrt(variance);

            this.categoryAverages[category] = {
                mean,
                stdDev,
                min: Math.min(...amounts),
                max: Math.max(...amounts),
                median: this.calculateMedian(amounts)
            };
        });

        // Calculate income stats
        if (monthlyIncome.length > 0) {
            const incomeMean = monthlyIncome.reduce((a, b) => a + b, 0) / monthlyIncome.length;
            const incomeVariance = monthlyIncome.reduce((sum, val) => sum + Math.pow(val - incomeMean, 2), 0) / monthlyIncome.length;

            this.incomeStats = {
                mean: incomeMean,
                stdDev: Math.sqrt(incomeVariance)
            };
        }

        // Detect seasonal patterns
        this.detectSeasonalPatterns(transactions);

        console.log('Budget recommender trained');
        console.log('Categories analyzed:', Object.keys(this.categoryAverages).length);
        console.log('Average monthly income:', Math.round(this.incomeStats.mean * 100) / 100);
    }

    /**
     * Calculate median
     * @param {Array} values - Array of numbers
     * @returns {number} - Median value
     */
    calculateMedian(values) {
        const sorted = [...values].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 === 0
            ? (sorted[mid - 1] + sorted[mid]) / 2
            : sorted[mid];
    }

    /**
     * Detect seasonal spending patterns
     * @param {Array} transactions - Transaction history
     */
    detectSeasonalPatterns(transactions) {
        const monthlyByCategory = {};

        transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                const month = new Date(t.date).getMonth(); // 0-11
                const amount = Math.abs(parseFloat(t.amount));

                if (!monthlyByCategory[t.category]) {
                    monthlyByCategory[t.category] = Array(12).fill(0).map(() => []);
                }

                monthlyByCategory[t.category][month].push(amount);
            });

        // Calculate average spending per month for each category
        this.seasonalPatterns = {};
        Object.entries(monthlyByCategory).forEach(([category, monthlyData]) => {
            this.seasonalPatterns[category] = monthlyData.map(monthAmounts => {
                if (monthAmounts.length === 0) return 0;
                return monthAmounts.reduce((a, b) => a + b, 0) / monthAmounts.length;
            });
        });
    }

    /**
     * Recommend budget for a specific category
     * @param {string} category - Category name
     * @param {string} strategy - 'conservative' | 'moderate' | 'flexible'
     * @returns {Object} - Budget recommendation
     */
    recommendCategoryBudget(category, strategy = 'moderate') {
        const baseline = this.categoryAverages[category];

        if (!baseline) {
            return {
                category,
                recommended: 0,
                strategy,
                confidence: 0,
                message: 'No historical data for this category'
            };
        }

        // Strategy multipliers
        const strategyMultipliers = {
            conservative: 0.9, // 10% below average
            moderate: 1.1,     // 10% above average
            flexible: 1.3      // 30% above average
        };

        const multiplier = strategyMultipliers[strategy] || 1.1;
        const recommended = baseline.mean * multiplier;

        // Calculate confidence based on data consistency
        const coefficientOfVariation = baseline.stdDev / baseline.mean;
        const confidence = Math.max(0, Math.min(100, Math.round((1 - coefficientOfVariation) * 100)));

        return {
            category,
            recommended: Math.round(recommended * 100) / 100,
            strategy,
            confidence,
            baseline: {
                average: Math.round(baseline.mean * 100) / 100,
                min: Math.round(baseline.min * 100) / 100,
                max: Math.round(baseline.max * 100) / 100,
                median: Math.round(baseline.median * 100) / 100
            },
            message: this.getBudgetMessage(strategy, recommended, baseline)
        };
    }

    /**
     * Get budget message
     * @param {string} strategy - Budget strategy
     * @param {number} recommended - Recommended amount
     * @param {Object} baseline - Baseline statistics
     * @returns {string} - Budget message
     */
    getBudgetMessage(strategy, recommended, baseline) {
        const diff = ((recommended - baseline.mean) / baseline.mean) * 100;

        if (strategy === 'conservative') {
            return `Conservative budget ${Math.abs(diff).toFixed(0)}% below your average spending`;
        } else if (strategy === 'flexible') {
            return `Flexible budget ${Math.abs(diff).toFixed(0)}% above your average spending`;
        } else {
            return `Moderate budget ${Math.abs(diff).toFixed(0)}% above your average spending`;
        }
    }

    /**
     * Recommend overall monthly budget
     * @param {string} strategy - Budget strategy
     * @param {number} currentMonth - Current month (0-11)
     * @returns {Object} - Budget recommendations
     */
    recommendMonthlyBudget(strategy = 'moderate', currentMonth = new Date().getMonth()) {
        const categoryBudgets = {};
        let totalBudget = 0;

        Object.keys(this.categoryAverages).forEach(category => {
            const budget = this.recommendCategoryBudget(category, strategy);

            // Apply seasonal adjustment
            if (this.seasonalPatterns[category] && this.seasonalPatterns[category][currentMonth] > 0) {
                const seasonalFactor = this.seasonalPatterns[category][currentMonth] / this.categoryAverages[category].mean;
                budget.recommended *= seasonalFactor;
                budget.recommended = Math.round(budget.recommended * 100) / 100;
                budget.seasonallyAdjusted = true;
            }

            categoryBudgets[category] = budget;
            totalBudget += budget.recommended;
        });

        // Calculate savings recommendation
        const savingsRate = this.calculateSavingsRate(totalBudget);

        return {
            strategy,
            month: currentMonth,
            totalBudget: Math.round(totalBudget * 100) / 100,
            categoryBudgets,
            savingsRecommendation: savingsRate,
            incomeRequired: Math.round((totalBudget / (1 - savingsRate.rate)) * 100) / 100
        };
    }

    /**
     * Calculate recommended savings rate
     * @param {number} totalExpenses - Total monthly expenses
     * @returns {Object} - Savings recommendation
     */
    calculateSavingsRate(totalExpenses) {
        const income = this.incomeStats.mean;

        if (income === 0) {
            return {
                rate: 0.2, // Default 20% savings rate
                amount: totalExpenses * 0.25, // 20% of expenses + expenses = 125% of expenses
                message: 'Default 20% savings rate (no income data available)'
            };
        }

        // Calculate based on 50/30/20 rule
        const necessities = totalExpenses * 0.5;
        const wants = totalExpenses * 0.3;
        const savings = income - necessities - wants;
        const savingsRate = Math.max(0.1, Math.min(0.3, savings / income)); // Between 10% and 30%

        return {
            rate: Math.round(savingsRate * 100) / 100,
            amount: Math.round(income * savingsRate * 100) / 100,
            message: `Based on 50/30/20 rule with your income of ${Math.round(income * 100) / 100}`
        };
    }

    /**
     * Provide personalized recommendations
     * @param {Array} recentTransactions - Recent transactions
     * @returns {Object} - Personalized recommendations
     */
    getPersonalizedRecommendations(recentTransactions) {
        const recommendations = [];

        // Analyze spending by category
        const categorySpending = {};
        const last30Days = recentTransactions.filter(t => {
            const daysDiff = (Date.now() - new Date(t.date).getTime()) / (1000 * 60 * 60 * 24);
            return daysDiff <= 30 && t.type === 'expense';
        });

        last30Days.forEach(t => {
            categorySpending[t.category] = (categorySpending[t.category] || 0) + Math.abs(parseFloat(t.amount));
        });

        // Check for overspending
        Object.entries(categorySpending).forEach(([category, spent]) => {
            const baseline = this.categoryAverages[category];
            if (baseline && spent > baseline.mean * 1.5) {
                recommendations.push({
                    type: 'warning',
                    category,
                    message: `You're spending ${Math.round((spent / baseline.mean - 1) * 100)}% more than usual on ${category}`,
                    suggestion: `Consider reducing ${category} spending to ${Math.round(baseline.mean * 100) / 100} this month`,
                    priority: 'high'
                });
            }
        });

        // Check for missing essential categories
        const essentialCategories = ['food', 'groceries', 'utilities', 'rent', 'housing'];
        const userCategories = Object.keys(categorySpending);

        essentialCategories.forEach(essential => {
            if (!userCategories.some(cat => cat.toLowerCase().includes(essential))) {
                recommendations.push({
                    type: 'info',
                    category: essential,
                    message: `No ${essential} expenses recorded in the last 30 days`,
                    suggestion: 'Make sure to track all essential expenses',
                    priority: 'low'
                });
            }
        });

        // Positive reinforcement for good behavior
        if (recommendations.length === 0) {
            recommendations.push({
                type: 'success',
                message: 'Great job! Your spending is well within normal ranges',
                suggestion: 'Keep up the good financial habits',
                priority: 'low'
            });
        }

        return {
            recommendations,
            analyzedPeriod: 'Last 30 days',
            totalRecommendations: recommendations.length
        };
    }

    /**
     * Get model statistics
     * @returns {Object} - Model statistics
     */
    getStats() {
        return {
            categoriesTracked: Object.keys(this.categoryAverages).length,
            avgMonthlyIncome: Math.round(this.incomeStats.mean * 100) / 100,
            hasSeasonalData: Object.keys(this.seasonalPatterns).length > 0,
            categories: Object.keys(this.categoryAverages)
        };
    }
}

export default BudgetRecommender;
