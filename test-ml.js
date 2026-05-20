import mlService from './ml/ml-service.js';

// Sample transaction data for testing
const sampleTransactions = [
    // Week 1
    { description: 'Groceries at Walmart', amount: 85.50, type: 'expense', category: 'groceries', date: '2025-11-01' },
    { description: 'Gas Station', amount: 45.00, type: 'expense', category: 'transportation', date: '2025-11-02' },
    { description: 'Coffee at Starbucks', amount: 5.99, type: 'expense', category: 'food', date: '2025-11-03' },
    { description: 'Monthly Salary', amount: 3500.00, type: 'income', category: 'salary', date: '2025-11-01' },

    // Week 2
    { description: 'Electric Bill', amount: 120.00, type: 'expense', category: 'utilities', date: '2025-11-08' },
    { description: 'Internet Bill', amount: 60.00, type: 'expense', category: 'utilities', date: '2025-11-08' },
    { description: 'Restaurant Dinner', amount: 75.00, type: 'expense', category: 'food', date: '2025-11-09' },
    { description: 'Grocery Store', amount: 95.00, type: 'expense', category: 'groceries', date: '2025-11-10' },

    // Week 3
    { description: 'Netflix Subscription', amount: 15.99, type: 'expense', category: 'entertainment', date: '2025-11-15' },
    { description: 'Spotify Premium', amount: 9.99, type: 'expense', category: 'entertainment', date: '2025-11-15' },
    { description: 'Coffee Shop', amount: 4.50, type: 'expense', category: 'food', date: '2025-11-16' },
    { description: 'Gas Station', amount: 50.00, type: 'expense', category: 'transportation', date: '2025-11-17' },

    // Week 4
    { description: 'Shopping at Target', amount: 120.00, type: 'expense', category: 'shopping', date: '2025-11-22' },
    { description: 'Groceries', amount: 80.00, type: 'expense', category: 'groceries', date: '2025-11-23' },
    { description: 'Movie Tickets', amount: 35.00, type: 'expense', category: 'entertainment', date: '2025-11-24' },
    { description: 'Restaurant Lunch', amount: 25.00, type: 'expense', category: 'food', date: '2025-11-25' },

    // Week 5
    { description: 'Pharmacy', amount: 45.00, type: 'expense', category: 'healthcare', date: '2025-11-29' },
    { description: 'Coffee', amount: 6.00, type: 'expense', category: 'food', date: '2025-11-30' },
    { description: 'Groceries', amount: 90.00, type: 'expense', category: 'groceries', date: '2025-12-01' },
    { description: 'Gas', amount: 48.00, type: 'expense', category: 'transportation', date: '2025-12-02' },

    // Recent transactions
    { description: 'Restaurant', amount: 55.00, type: 'expense', category: 'food', date: '2025-12-05' },
    { description: 'Groceries', amount: 85.00, type: 'expense', category: 'groceries', date: '2025-12-07' },
    { description: 'Coffee', amount: 5.50, type: 'expense', category: 'food', date: '2025-12-08' },
    { description: 'Online Shopping', amount: 150.00, type: 'expense', category: 'shopping', date: '2025-12-09' },

    // Anomalous transaction (should be detected)
    { description: 'Large Purchase', amount: 1500.00, type: 'expense', category: 'shopping', date: '2025-12-10' },
];

async function testMLModels() {
    console.log('🧪 Testing ML Models\n');
    console.log('='.repeat(80));

    // 1. Train Models
    console.log('\n📚 1. TRAINING MODELS\n');
    const trainResult = mlService.trainModels(sampleTransactions);
    console.log('Training Result:', JSON.stringify(trainResult, null, 2));

    // 2. Predict Expenses
    console.log('\n' + '='.repeat(80));
    console.log('\n📈 2. EXPENSE PREDICTIONS\n');
    const predictions = mlService.predictExpenses(7, sampleTransactions);
    console.log('Predictions for next 7 days:');
    if (predictions.success) {
        console.log(`Total Predicted: $${predictions.summary.totalPredicted.toFixed(2)}`);
        console.log(`Average Daily: $${predictions.summary.avgDaily.toFixed(2)}`);
        console.log('\nDaily Breakdown:');
        predictions.predictions.forEach(pred => {
            console.log(`  ${pred.date}: $${pred.predictedAmount.toFixed(2)}`);
        });
    }

    // 3. Category Suggestion
    console.log('\n' + '='.repeat(80));
    console.log('\n🏷️  3. CATEGORY SUGGESTION\n');
    const categorySuggestion = mlService.suggestCategory(
        'Lunch at restaurant',
        28.50,
        sampleTransactions
    );
    if (categorySuggestion.success) {
        console.log('Description: "Lunch at restaurant"');
        console.log('Amount: $28.50');
        console.log(`\nRecommended Category: ${categorySuggestion.primary.category}`);
        console.log(`Confidence: ${categorySuggestion.primary.confidence}%`);
        console.log('\nProbabilities:');
        Object.entries(categorySuggestion.primary.probabilities)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .forEach(([cat, prob]) => {
                console.log(`  ${cat}: ${prob}%`);
            });
    }

    // 4. Anomaly Detection
    console.log('\n' + '='.repeat(80));
    console.log('\n⚠️  4. ANOMALY DETECTION\n');
    const anomalyCheck = mlService.checkAnomaly(
        {
            description: 'Large Purchase',
            amount: 1500.00,
            type: 'expense',
            category: 'shopping',
            date: '2025-12-10'
        },
        sampleTransactions
    );
    if (anomalyCheck.success) {
        console.log(`Is Anomaly: ${anomalyCheck.isAnomaly}`);
        console.log(`Anomaly Score: ${anomalyCheck.anomalyScore}`);
        console.log(`Risk Level: ${anomalyCheck.riskLevel.toUpperCase()}`);
        if (anomalyCheck.anomalies.length > 0) {
            console.log('\nDetected Issues:');
            anomalyCheck.anomalies.forEach(a => {
                console.log(`  - ${a.message} (Severity: ${a.severity}/10)`);
            });
        }
    }

    // 5. Spending Insights
    console.log('\n' + '='.repeat(80));
    console.log('\n💡 5. SPENDING INSIGHTS\n');
    const insights = mlService.getInsights(sampleTransactions, 30);
    if (insights.success) {
        console.log(`Period: ${insights.insights.period}`);
        console.log(`Total Spent: $${insights.insights.totalSpent.toFixed(2)}`);
        console.log(`Average Daily Spending: $${insights.insights.avgDailySpending.toFixed(2)}`);
        console.log(`Transaction Count: ${insights.insights.transactionCount}`);
        console.log(`\nTrend: ${insights.insights.trend.toUpperCase()} by ${insights.insights.trendPercentage}%`);
        console.log('\nTop Spending Categories:');
        insights.insights.topCategories.forEach((cat, idx) => {
            console.log(`  ${idx + 1}. ${cat.category}: $${cat.amount.toFixed(2)} (${cat.percentage}%)`);
        });
    }

    // 6. Budget Recommendations
    console.log('\n' + '='.repeat(80));
    console.log('\n💰 6. BUDGET RECOMMENDATIONS\n');
    const budgetRecs = mlService.getBudgetRecommendations('moderate', sampleTransactions);
    if (budgetRecs.success) {
        console.log('Strategy: Moderate');
        console.log(`Total Monthly Budget: $${budgetRecs.summary.totalBudget.toFixed(2)}`);
        console.log(`Recommended Savings: $${budgetRecs.summary.savingsGoal.toFixed(2)}`);
        console.log('\nCategory Budgets (Top 5):');
        const categoryEntries = Object.entries(budgetRecs.monthlyBudget.categoryBudgets)
            .sort((a, b) => b[1].recommended - a[1].recommended)
            .slice(0, 5);
        categoryEntries.forEach(([cat, budget]) => {
            console.log(`  ${cat}: $${budget.recommended.toFixed(2)} (${budget.confidence}% confidence)`);
        });

        if (budgetRecs.personalizedRecommendations.length > 0) {
            console.log('\nPersonalized Recommendations:');
            budgetRecs.personalizedRecommendations.forEach((rec, idx) => {
                console.log(`  ${idx + 1}. [${rec.type.toUpperCase()}] ${rec.message}`);
                console.log(`     → ${rec.suggestion}`);
            });
        }
    }

    // 7. Comprehensive Analysis
    console.log('\n' + '='.repeat(80));
    console.log('\n📊 7. COMPREHENSIVE ANALYSIS\n');
    const analysis = await mlService.getComprehensiveAnalysis(sampleTransactions, 'test-user-123');
    if (analysis.success) {
        console.log(`Generated At: ${analysis.generatedAt}`);
        console.log(`User ID: ${analysis.userId}`);
        console.log('\nModel Statistics:');
        console.log(`  - Expense Predictor: ${analysis.modelStats.expensePredictor.trained ? '✅' : '❌'} Trained`);
        console.log(`  - Category Classifier: ${analysis.modelStats.categoryClassifier.trained ? '✅' : '❌'} Trained`);
        console.log(`  - Anomaly Detector: ${Object.keys(analysis.modelStats.anomalyDetector.categoryBaselines).length} categories tracked`);
        console.log(`  - Budget Recommender: ${analysis.modelStats.budgetRecommender.categoriesTracked} categories tracked`);

        if (analysis.anomalies && analysis.anomalies.length > 0) {
            console.log(`\n🚨 Recent Anomalies Detected: ${analysis.anomalies.length}`);
            analysis.anomalies.forEach((anomaly, idx) => {
                console.log(`  ${idx + 1}. ${anomaly.transaction.description} - $${anomaly.transaction.amount}`);
                console.log(`     Risk: ${anomaly.riskLevel.toUpperCase()}, Score: ${anomaly.anomalyScore}`);
            });
        }
    }

    console.log('\n' + '='.repeat(80));
    console.log('\n✅ All tests completed!\n');
}

// Run tests
testMLModels().catch(console.error);
