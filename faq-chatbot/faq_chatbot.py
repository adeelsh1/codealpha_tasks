import string
import nltk
from nltk.tokenize import word_tokenize
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# --- 1. SETUP & DOWNLOAD NLTK DATA ---
# Modern NLTK versions require 'punkt_tab' along with standard packages
required_packages = ['punkt', 'punkt_tab', 'stopwords', 'wordnet', 'omw-1.4']

for package in required_packages:
    try:
        nltk.data.find(f'tokenizers/{package}' if 'punkt' in package else f'corpora/{package}')
    except LookupError:
        nltk.download(package, quiet=True)

# Double-check fallback for punkt_tab specifically
try:
    nltk.data.find('tokenizers/punkt_tab')
except LookupError:
    nltk.download('punkt_tab', quiet=True)

# --- 2. FAQ DATA COLLECTION ---
faq_data = {
    "How do I reset my smart thermostat?": "To reset your thermostat, press and hold the main screen for 10 seconds until it reboots.",
    "How can I connect the device to Wi-Fi?": "Go to Settings > Network on the device, select your Wi-Fi network, and enter the password using the companion app.",
    "What is the warranty period for this product?": "Our smart thermostats come with a standard 2-year limited warranty from the date of purchase.",
    "How do I change the battery?": "Pull the device off the wall plate and insert two new AA alkaline batteries into the back compartment.",
    "Can I control it when I am not at home?": "Yes, you can control the thermostat remotely using our mobile app, provided the thermostat is connected to your home Wi-Fi.",
    "Why is the screen blank or unresponsive?": "A blank screen usually means the batteries are dead or the device is not receiving power from the HVAC system. Try replacing the batteries.",
    "Does it work with Alexa or Google Assistant?": "Yes, it is fully compatible with both Amazon Alexa and Google Assistant. You can link them via the respective smart home apps."
}

questions = list(faq_data.keys())
answers = list(faq_data.values())

# --- 3. NLP PREPROCESSING ---
lemmatizer = WordNetLemmatizer()
stop_words = set(stopwords.words('english'))

def preprocess_text(text):
    """
    Tokenizes, lowercases, removes punctuation and stopwords, and lemmatizes the text.
    """
    # Convert to lowercase
    text = text.lower()
    
    # Tokenize text
    tokens = word_tokenize(text)
    
    # Remove punctuation and stop words, then lemmatize
    clean_tokens = []
    for token in tokens:
        if token not in string.punctuation and token not in stop_words:
            lemma = lemmatizer.lemmatize(token)
            clean_tokens.append(lemma)
            
    # Re-join into a single string for the Vectorizer
    return " ".join(clean_tokens)

# --- 4. VECTORIZATION & MODEL TRAINING ---
vectorizer = TfidfVectorizer(preprocessor=preprocess_text)
tfidf_matrix = vectorizer.fit_transform(questions)

# --- 5. INTENT MATCHING ---
def get_bot_response(user_input):
    """
    Matches user input to the closest FAQ using Cosine Similarity.
    """
    user_tfidf = vectorizer.transform([user_input])
    similarities = cosine_similarity(user_tfidf, tfidf_matrix)
    
    best_match_idx = similarities.argmax()
    best_match_score = similarities[0, best_match_idx]
    
    if best_match_score > 0.15:
        return answers[best_match_idx]
    else:
        return "I'm sorry, I couldn't find an answer to that. Can you try rephrasing your question?"

# --- 6. SIMPLE TERMINAL CHAT UI ---
def chat():
    print("\n🤖 Smart Home Support Bot 🤖")
    print("Ask me anything about your Smart Thermostat! (Type 'quit' or 'exit' to stop)")
    print("-" * 50)
    
    while True:
        try:
            user_msg = input("You: ")
            if user_msg.lower() in ['quit', 'exit']:
                print("Bot: Goodbye! Have a great day.")
                break
                
            response = get_bot_response(user_msg)
            print(f"Bot: {response}\n")
        except KeyboardInterrupt:
            print("\nBot: Goodbye!")
            break

if __name__ == "__main__":
    chat()