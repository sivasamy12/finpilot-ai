# FinPilot AI

[![Tests](https://github.com/sivasamy12/finpilot-ai/actions/workflows/test.yml/badge.svg)](https://github.com/sivasamy12/finpilot-ai/actions/workflows/test.yml)

A personal finance dashboard for Indian rupees. Categorize expenses locally, track a monthly limit and explore six months of cash flow. No external AI service, API key or bank login.

## Try it

Download the repository and open **index.html** in a modern browser with local storage enabled. For consistent storage across sessions, serve the directory at a stable local URL with these commands.

```sh
git clone https://github.com/sivasamy12/finpilot-ai.git
cd finpilot-ai
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000. The dashboard starts in demo mode with fictional transactions. Choose **Use my own data** for a separate, initially empty ledger. Reloading returns to the demo. Switch back to see saved personal entries.

1. Add an expense named Orchid. An unknown merchant defaults to Other.
2. Change the category on that row to Food.
3. Add another Orchid purchase and check the suggestion before saving.
4. Set a monthly limit and compare spending with the previous five months.

## How classification works

A multinomial naive Bayes classifier uses word counts, uniform class priors and add-one smoothing. Each category starts with a small English vocabulary. Manually labelled expenses contribute three copies of each token. Automatically inferred labels are excluded from training. Predictions are computed when needed from the current ledger, so deleting a labelled row removes its influence.

Unknown tokens are ignored. Ties and descriptions with no known words fall back to Other. This small model can confuse ambiguous merchants. Review labels before relying on totals. The tests check behavior, not real-world prediction accuracy.

## CSV import

```csv
date,description,amount,category
2026-01-01,Salary,45000,Income
2026-01-02,"Cafe, Chennai",-245.50,Food
2026-01-03,Uber,-320,
```

Use ISO dates and signed decimal amounts without currency symbols or thousands separators. Positive values are income. Negative values are expenses. Omit the category column or leave it blank for automatic labels. Supported expense categories are Food, Travel, Housing, Bills, Shopping, Leisure, Health and Other. Quoted single-line descriptions are supported. Imports append rows without deduplication. Files are limited to 500 KB and imports to 3,000 total entries.

## Privacy and limits

Data stays in browser local storage, unencrypted. Other users of the same browser profile can view it. Clearing site data removes saved entries. There is no cloud sync or recovery. Keep your own backup, avoid shared devices and never commit personal transaction files. Net cash flow is income minus expenses in the selected month, not a bank balance.

## Tests

Run `node --test model.test.js` with Node 22 or later. GitHub Actions also uses Python Playwright to check the dashboard in Chromium and saves a screenshot as a workflow artifact.
