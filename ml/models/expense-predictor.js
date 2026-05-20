/**
 * Expense Prediction Model
 * Uses simple linear regression for time series forecasting
 */

class ExpensePredictor {
    constructor() {
        this.weights = null;
        this.bias = 0;
        this.learningRate = 0.01;
        this.epochs = 1000;
    }

    /**
     * Prepare data for training
     * @param {Array} transactions - Array of transaction objects
     * @returns {Object} - Training data with features and labels
     */
    prepareData(transactions) {
        // Group transactions by date
        const dailyExpenses = {};

        transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                const date = new Date(t.date).toISOString().split('T')[0];
                // Expenses are stored as negative values, so take absolute value
                dailyExpenses[date] = (dailyExpenses[date] || 0) + Math.abs(parseFloat(t.amount));
            });

        // Convert to array and sort by date
        const sortedData = Object.entries(dailyExpenses)
            .map(([date, amount]) => ({
                timestamp: new Date(date).getTime(),
                amount: amount
            }))
            .sort((a, b) => a.timestamp - b.timestamp);

        // Normalize timestamps to day indices
        const minTimestamp = sortedData[0]?.timestamp || Date.now();
        const features = sortedData.map((d, idx) => [
            idx, // day index
            new Date(d.timestamp).getDay(), // day of week (0-6)
            new Date(d.timestamp).getDate(), // day of month (1-31)
            new Date(d.timestamp).getMonth() // month (0-11)
        ]);

        const labels = sortedData.map(d => d.amount);

        return { features, labels, sortedData };
    }

    /**
     * Train the model using gradient descent
     * @param {Array} features - Training features
     * @param {Array} labels - Training labels
     */
    train(features, labels) {
        if (features.length === 0) {
            console.log('No data to train on');
            return;
        }

        const numFeatures = features[0].length;
        this.weights = new Array(numFeatures).fill(0);
        this.bias = 0;

        // Simple gradient descent
        for (let epoch = 0; epoch < this.epochs; epoch++) {
            let totalLoss = 0;

            for (let i = 0; i < features.length; i++) {
                const x = features[i];
                const y = labels[i];

                // Forward pass
                const prediction = this.predict(x);
                const error = prediction - y;
                totalLoss += error * error;

                // Backward pass - update weights
                for (let j = 0; j < numFeatures; j++) {
                    this.weights[j] -= this.learningRate * error * x[j];
                }
                this.bias -= this.learningRate * error;
            }

            // Log progress every 100 epochs
            if (epoch % 100 === 0) {
                const avgLoss = totalLoss / features.length;
                console.log(`Epoch ${epoch}, Loss: ${avgLoss.toFixed(2)}`);
            }
        }
    }

    /**
     * Make a prediction for a single input
     * @param {Array} features - Feature vector
     * @returns {number} - Predicted value
     */
    predict(features) {
        if (!this.weights) return 0;

        let sum = this.bias;
        for (let i = 0; i < features.length; i++) {
            sum += this.weights[i] * features[i];
        }
        return Math.max(0, sum); // Expenses can't be negative
    }

    /**
     * Predict future expenses
     * @param {number} daysAhead - Number of days to predict
     * @param {Array} historicalData - Historical transaction data
     * @returns {Array} - Predictions for future days
     */
    predictFuture(daysAhead, historicalData) {
        const { sortedData } = this.prepareData(historicalData);

        if (sortedData.length === 0) {
            return Array(daysAhead).fill(0).map((_, i) => ({
                date: new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                predictedAmount: 0
            }));
        }

        // Calculate overall average daily expense
        const totalExpenses = sortedData.reduce((sum, d) => sum + d.amount, 0);
        const avgDailyExpense = totalExpenses / sortedData.length;

        // Add logging to debug
        console.log(`📊 Prediction Debug: ${sortedData.length} days of data, Avg: ₹${avgDailyExpense.toFixed(2)}`);
        console.log(`Total expenses: ₹${totalExpenses.toFixed(2)}`);
        if (sortedData.length > 0) {
            console.log(`First day: ${new Date(sortedData[0].timestamp).toISOString().split('T')[0]} - ₹${sortedData[0].amount.toFixed(2)}`);
            console.log(`Last day: ${new Date(sortedData[sortedData.length - 1].timestamp).toISOString().split('T')[0]} - ₹${sortedData[sortedData.length - 1].amount.toFixed(2)}`);
        }

        // Calculate day-of-week patterns (0 = Sunday, 6 = Saturday)
        const dayOfWeekExpenses = Array(7).fill(0).map(() => []);
        sortedData.forEach(d => {
            const dayOfWeek = new Date(d.timestamp).getDay();
            dayOfWeekExpenses[dayOfWeek].push(d.amount);
        });

        // Calculate average for each day of week
        const dayOfWeekAvg = dayOfWeekExpenses.map(expenses => {
            if (expenses.length === 0) return avgDailyExpense;
            return expenses.reduce((sum, amt) => sum + amt, 0) / expenses.length;
        });

        // Use recent trend (last 7 days) to adjust predictions
        const recentData = sortedData.slice(-Math.min(7, sortedData.length));
        const recentAvg = recentData.reduce((sum, d) => sum + d.amount, 0) / recentData.length;

        // Cap recent average to prevent extreme predictions
        const cappedRecentAvg = Math.min(recentAvg, avgDailyExpense * 1.5);
        console.log(`Recent avg: ₹${recentAvg.toFixed(2)}, Capped: ₹${cappedRecentAvg.toFixed(2)}`);

        // Blend factor: 70% recent trend, 30% historical day-of-week pattern
        const trendWeight = 0.7;
        const patternWeight = 0.3;

        const lastDate = new Date(sortedData[sortedData.length - 1].timestamp);
        const predictions = [];

        for (let i = 1; i <= daysAhead; i++) {
            const futureDate = new Date(lastDate);
            futureDate.setDate(lastDate.getDate() + i);
            const dayOfWeek = futureDate.getDay();

            // Combine recent trend with day-of-week pattern
            let predicted = (cappedRecentAvg * trendWeight) + (dayOfWeekAvg[dayOfWeek] * patternWeight);

            // Safety cap: don't predict more than 2x the historical average
            predicted = Math.min(predicted, avgDailyExpense * 2);

            predictions.push({
                date: futureDate.toISOString().split('T')[0],
                predictedAmount: Math.max(0, Math.round(predicted * 100) / 100)
            });
        }

        return predictions;
    }

    /**
     * Get model statistics
     * @param {Array} transactions - Transaction data
     * @returns {Object} - Model statistics
     */
    getStats(transactions) {
        const { features, labels } = this.prepareData(transactions);

        if (features.length === 0) {
            return {
                trained: false,
                dataPoints: 0,
                avgExpense: 0,
                accuracy: 0
            };
        }

        // Calculate R-squared
        const predictions = features.map(f => this.predict(f));
        const meanLabel = labels.reduce((a, b) => a + b, 0) / labels.length;

        const totalSS = labels.reduce((sum, y) => sum + Math.pow(y - meanLabel, 2), 0);
        const residualSS = labels.reduce((sum, y, i) => sum + Math.pow(y - predictions[i], 2), 0);

        const rSquared = totalSS > 0 ? 1 - (residualSS / totalSS) : 0;

        return {
            trained: true,
            dataPoints: features.length,
            avgExpense: Math.round(meanLabel * 100) / 100,
            accuracy: Math.round(Math.max(0, rSquared) * 100)
        };
    }
}

export default ExpensePredictor;
