cd# ML Features for FinanceFlow

This document describes the machine learning algorithms integrated into the FinanceFlow application.

## Overview

We've added four powerful ML models to provide intelligent financial insights:

1. **Expense Predictor** - Predicts future spending patterns
2. **Category Classifier** - Auto-categorizes transactions
3. **Anomaly Detector** - Identifies unusual spending behavior
4. **Budget Recommender** - Provides personalized budget suggestions

## ML Models

### 1. Expense Predictor

**Algorithm**: Linear Regression with Gradient Descent

**Purpose**: Predicts future daily expenses based on historical spending patterns.

**Features**:
- Day index
- Day of week (0-6)
- Day of month (1-31)
- Month (0-11)

**How it works**:
1. Groups transactions by date
2. Extracts temporal features
3. Trains a linear regression model using gradient descent
4. Predicts future expenses for the next N days

**Accuracy**: Measured using R-squared score

**API Endpoint**: `POST /api/ml/predict-expenses`

```json
{
  "transactions": [...],
  "daysAhead": 7
}
```

---

### 2. Category Classifier

**Algorithm**: Naive Bayes Classification

**Purpose**: Automatically suggests categories for new transactions based on description text.

**How it works**:
1. Tokenizes transaction descriptions
2. Builds vocabulary from historical data
3. Calculates word probabilities per category
4. Uses Bayes theorem to classify new transactions

**Features**:
- Text-based classification using transaction descriptions
- Amount-based suggestions using statistical similarity
- Confidence scores for predictions

**API Endpoint**: `POST /api/ml/suggest-category`

```json
{
  "description": "Coffee at Starbucks",
  "amount": 5.99,
  "transactions": [...]
}
```

---

### 3. Anomaly Detector

**Algorithm**: Statistical Anomaly Detection (Z-Score Method)

**Purpose**: Detects unusual spending patterns that may indicate fraud, mistakes, or significant behavior changes.

**Detection Types**:
1. **Amount Anomaly**: Transaction amount is significantly different from category average
2. **Frequency Anomaly**: Transactions occurring at unusual intervals
3. **Burst Detection**: Multiple transactions in a short time period
4. **Rare Category**: Transactions in rarely used categories

**Threshold**: 2.5 standard deviations (configurable)

**Risk Levels**:
- Low (score < 20)
- Medium (score 20-50)
- High (score 50-80)
- Critical (score > 80)

**API Endpoint**: `POST /api/ml/check-anomaly`

```json
{
  "transaction": {
    "description": "Large purchase",
    "amount": 1500,
    "category": "shopping",
    "date": "2025-12-11"
  },
  "recentTransactions": [...]
}
```

---

### 4. Budget Recommender

**Algorithm**: Statistical Analysis with Seasonal Adjustment

**Purpose**: Provides personalized budget recommendations based on spending history and patterns.

**Strategies**:
1. **Conservative**: 10% below average spending
2. **Moderate**: 10% above average spending (default)
3. **Flexible**: 30% above average spending

**Features**:
- Category-wise budget recommendations
- Seasonal pattern detection
- Savings rate calculation (based on 50/30/20 rule)
- Personalized spending alerts

**How it works**:
1. Analyzes historical spending per category
2. Calculates mean, median, min, max for each category
3. Detects seasonal patterns (12-month cycle)
4. Applies strategy multiplier
5. Adjusts for seasonal factors
6. Calculates recommended savings rate

**API Endpoint**: `POST /api/ml/budget-recommendations`

```json
{
  "strategy": "moderate",
  "recentTransactions": [...]
}
```

---

## ML Service Architecture

### Backend (Node.js/Express)

```
bill-ai-backend/
├── ml/
│   ├── models/
│   │   ├── expense-predictor.js
│   │   ├── category-classifier.js
│   │   ├── anomaly-detector.js
│   │   └── budget-recommender.js
│   └── ml-service.js
└── routes/
    └── ml.js
```

### Frontend (React/TypeScript)

```
chartful-zen/
├── src/
│   ├── hooks/
│   │   └── useMLService.ts
│   └── components/
│       └── dashboard/
│           └── MLInsights.tsx
```

---

## API Endpoints

### Training
- `POST /api/ml/train` - Train all ML models with transaction data

### Predictions & Analysis
- `POST /api/ml/predict-expenses` - Predict future expenses
- `POST /api/ml/suggest-category` - Suggest transaction category
- `POST /api/ml/check-anomaly` - Check for anomalous transactions
- `POST /api/ml/insights` - Get spending insights
- `POST /api/ml/budget-recommendations` - Get budget recommendations
- `POST /api/ml/comprehensive-analysis` - Get complete financial analysis

### Status
- `GET /api/ml/status` - Check ML service status
- `GET /api/ml/health` - Health check

---

## Usage

### 1. Train Models

Before using ML features, train the models with your transaction data:

```typescript
const { trainModels } = useMLService();
await trainModels(transactions);
```

**Requirements**: At least 5 transactions

### 2. Get Predictions

```typescript
const { predictExpenses } = useMLService();
const result = await predictExpenses(transactions, 7); // 7 days ahead
```

### 3. Category Suggestions

```typescript
const { suggestCategory } = useMLService();
const result = await suggestCategory(
  "Coffee at Starbucks",
  5.99,
  transactions
);
```

### 4. Anomaly Detection

```typescript
const { checkAnomaly } = useMLService();
const result = await checkAnomaly(newTransaction, recentTransactions);
```

### 5. Budget Recommendations

```typescript
const { getBudgetRecommendations } = useMLService();
const result = await getBudgetRecommendations('moderate', transactions);
```

### 6. Comprehensive Analysis

```typescript
const { getComprehensiveAnalysis } = useMLService();
const result = await getComprehensiveAnalysis(transactions, userId);
```

---

## Technical Details

### Data Requirements

| Model | Minimum Transactions | Recommended |
|-------|---------------------|-------------|
| Expense Predictor | 5 | 30+ |
| Category Classifier | 5 | 20+ |
| Anomaly Detector | 10 | 50+ |
| Budget Recommender | 20 | 90+ |

### Performance

- **Training Time**: < 2 seconds for 1000 transactions
- **Prediction Time**: < 100ms
- **Memory Usage**: ~5MB per user session

### Model Persistence

Currently, models are trained in-memory per session. For production:
- Implement model caching
- Store trained models in database
- Periodic retraining on schedule

---

## Future Enhancements

1. **Deep Learning Models**
   - LSTM for time series forecasting
   - Neural networks for classification

2. **Advanced Features**
   - Income prediction
   - Bill payment reminders
   - Subscription detection
   - Spending goal tracking

3. **Personalization**
   - User-specific model tuning
   - Adaptive learning from user feedback
   - Custom anomaly thresholds

4. **Integration**
   - Real-time transaction processing
   - Mobile push notifications for anomalies
   - Export insights as PDF reports

---

## Troubleshooting

### Models not training
- Ensure at least 5 transactions exist
- Check transaction data format
- Verify all required fields are present

### Low prediction accuracy
- Add more historical data
- Ensure data quality (no duplicates, errors)
- Retrain models after significant data additions

### Anomalies not detected
- Models need at least 10-20 transactions to establish baseline
- Adjust anomaly threshold if needed
- Verify transaction dates are correct

---

## Contributing

To add new ML models:

1. Create model file in `ml/models/`
2. Implement train() and predict() methods
3. Add to ML Service in `ml/ml-service.js`
4. Create API endpoint in `routes/ml.js`
5. Update frontend hook `useMLService.ts`
6. Add UI component for visualization

---

## License

MIT License - See LICENSE file for details

---

## Support

For questions or issues:
- Check documentation above
- Review API response error messages
- Enable debug logging in ML service
- Contact support team

---

**Built with ❤️ using JavaScript ML**
