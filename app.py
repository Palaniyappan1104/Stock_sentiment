from flask import Flask, request, jsonify
from flask_cors import CORS # Import CORS
from flask_caching import Cache # Import Cache
import os
from news_scapper import run_analysis_for_company 

app = Flask(__name__)
CORS(app) # Enable CORS for all routes

# Configure Cache
app.config["CACHE_TYPE"] = "SimpleCache" # or "RedisCache", "FileSystemCache", etc.
app.config["CACHE_DEFAULT_TIMEOUT"] = 300 # Cache timeout in seconds (e.g., 5 minutes)
cache = Cache(app)

@app.route('/analyze', methods=['GET'])
@cache.cached(timeout=300, query_string=True)
def analyze_stock():
    company_name = request.args.get('company')
    if not company_name:
        return jsonify({"error": "Company name is required"}), 400

    api_key = os.environ.get('NEWS_API_KEY_1') # Assuming you set this environment variable
    if not api_key:
        return jsonify({"error": "NEWS_API_KEY_1 environment variable not set."}), 500

    try:
        analysis_results = run_analysis_for_company(company_name, api_key)
        return jsonify(analysis_results)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True)
