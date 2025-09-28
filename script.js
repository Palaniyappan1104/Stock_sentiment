document.getElementById('analyzeBtn').addEventListener('click', async () => {
    const companyInput = document.getElementById('companyInput').value;
    const resultsDiv = document.getElementById('results');
    const loadingSpinner = document.getElementById('loadingSpinner');

    const companies = companyInput.split(',').map(company => company.trim()).filter(company => company !== '');

    if (companies.length === 0) {
        resultsDiv.innerHTML = '<p style="color: red;">Please enter at least one company name.</p>';
        return;
    }

    loadingSpinner.style.display = 'block';
    resultsDiv.innerHTML = '';

    const allResults = [];
    for (const company of companies) {
        try {
            const response = await fetch(`http://127.0.0.1:5000/analyze?company=${company}`);
            const data = await response.json();

            if (response.status !== 200) {
                allResults.push(`<div class="company-result"><h2>Analysis for ${company}</h2><p style="color: red;">Error: ${data.error}</p></div>`);
            } else {
                let newsHtml = '<h3>Latest News:</h3><ul>';
                data.news_articles.forEach(article => {
                    newsHtml += `
                        <li>
                            <h4><a href="${article.url}" target="_blank">${article.title}</a></h4>
                            <p>${article.description}</p>
                            <p>Sentiment: Compound: ${article.sentiment_scores.compound.toFixed(2)}, Pos: ${article.sentiment_scores.pos.toFixed(2)}, Neu: ${article.sentiment_scores.neu.toFixed(2)}, Neg: ${article.sentiment_scores.neg.toFixed(2)}</p>
                            ${article.key_entities.length > 0 ? `<p>Key Entities: ${article.key_entities.join(', ')}</p>` : ''}
                        </li>
                    `;
                });
                newsHtml += '</ul>';

                const companyResultHtml = `
                    <div class="company-result">
                        <h2>Analysis for ${data.company} (${data.ticker})</h2>
                        <p><strong>Market Signal:</strong> ${data.market_signal}</p>
                        <p><strong>Average Compound Sentiment:</strong> ${data.average_sentiment.toFixed(2)}</p>
                        ${newsHtml}
                        <div class="chart-container">
                            <canvas id="stockChart-${data.ticker}"></canvas>
                        </div>

                        <div class="word-cloud-container">
                            <h3>Top Keywords:</h3>
                            <div id="wordCloud-${data.ticker}" style="width: 100%; height: 300px;"></div>
                        </div>
                    </div>
                `;
                allResults.push(companyResultHtml);
                
                // Store data for chart rendering after all HTML is in place
                setTimeout(() => {
                    renderChart(data.ticker, data.stock_data, data.historical_sentiments);
                    renderWordCloud(data.ticker, data.word_frequencies);
                }, 0);
            }
        } catch (error) {
            allResults.push(`<div class="company-result"><h2>Analysis for ${company}</h2><p style="color: red;">An error occurred: ${error.message}</p></div>`);
        }
    }
    
    resultsDiv.innerHTML = `<div class="comparison-container">${allResults.join('')}</div>`;
    loadingSpinner.style.display = 'none';
});

function renderChart(ticker, stock_data, historical_sentiments) {
    const ctx = document.getElementById(`stockChart-${ticker}`).getContext('2d');
    const dates = stock_data.map(item => item.Date);
    const prices = stock_data.map(item => item.Close);

    // Prepare sentiment data for charting
    const sentimentDates = Object.keys(historical_sentiments).sort();
    const sentimentScores = sentimentDates.map(date => historical_sentiments[date]);

    new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: `${ticker} Stock Price`,
                    data: prices,
                    borderColor: 'rgb(75, 192, 192)',
                    tension: 0.1,
                    yAxisID: 'y-price',
                    fill: false
                },
                {
                    label: `Average Sentiment`,
                    data: sentimentScores,
                    borderColor: 'rgb(255, 99, 132)',
                    tension: 0.1,
                    yAxisID: 'y-sentiment',
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            stacked: false,
            scales: {
                x: {
                    type: 'category',
                    title: {
                        display: true,
                        text: 'Date'
                    }
                },
                'y-price': {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Price'
                    }
                },
                'y-sentiment': {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Sentiment Score'
                    },
                    grid: {
                        drawOnChartArea: false,
                    },
                    min: -1,
                    max: 1
                }
            }
        }
    });
}

function renderWordCloud(ticker, word_frequencies) {
    if (word_frequencies.length > 0) {
        WordCloud(document.getElementById(`wordCloud-${ticker}`), {
            list: word_frequencies,
            fontFamily: 'Arial, sans-serif',
            gridSize: 6,
            weightFactor: 3,
            color: 'random-dark',
            backgroundColor: '#f9f9f9',
            minSize: 10,
            drawOutOfBound: false,
            shrinkToFit: true,
            elliptical: false
        });
    }
}
