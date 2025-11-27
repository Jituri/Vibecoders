# 🌈 MoodTracker - Your Emotional Wellness Companion

A simple and beautiful tool where users log their mood and get instant emotional insights with personalized tips.

## ✨ Key Features

### 1. **Mood Logging** 
- Quick and intuitive interface to log your current emotional state
- 5 mood options: Amazing, Happy, Okay, Sad, Awful
- Add optional notes to capture thoughts and context
- Visual feedback with emoji representations

### 2. **Instant Insights**
- Get immediate emotional insights after logging your mood
- Real-time statistics including:
  - Current mood status
  - Total mood entries
  - Average mood score
  - Most frequent mood
  - Mood trend analysis (improving/stable/declining)

### 3. **Mood History**
- View all your past mood entries
- Chronological listing with dates, times, and notes
- Easy-to-read format with emoji indicators
- Option to clear all history

### 4. **Visual Mood Chart**
- Interactive line chart showing mood trends over time
- Last 10 mood entries displayed
- Color-coded visualization
- Hover to see detailed information

### 5. **Personalized Tips**
- Context-aware emotional wellness tips
- Recommendations based on your current mood
- Actionable advice for emotional well-being
- Supportive guidance for difficult times

## 🎯 What Makes It Unique

- **Instant Feedback**: No waiting - get insights immediately after logging
- **Simple & Fast**: Clean, intuitive interface - log your mood in seconds
- **Smart Analysis**: Automatic trend detection and personalized recommendations
- **Privacy First**: All data stored locally in your browser (localStorage)
- **Beautiful Design**: Modern, gradient-rich UI with smooth animations
- **No Setup Required**: Just open and start using - no registration needed

## 🚀 Getting Started

1. Open `index.html` in your web browser
2. Click on a mood emoji that represents how you're feeling
3. Optionally add a note about what's on your mind
4. Click "Save Mood Entry"
5. View your instant insights and personalized tips!

## 🆕 What's new — features you'll notice

The app has been extended with several thoughtful, demo-ready features to help people feel supported and to make the experience more interactive:

- 🎨 Dark mode — toggle light/dark themes; choice is stored locally.
- 🪪 Postcards — export any mood entry as a shareable PNG postcard (download or share). 
- 🎧 Music player & search — a calming music panel with a searchable playlist. It searches the iTunes catalog (India → fallback US) and can search YouTube as well when you connect a YouTube Data API key.
- 💬 In-app Chatbot Support Mode — quick, contextual conversation for Sad/Awful moods (coping tips, short activities, motivational nudges, and safety-first responses).
- 🌬 Guided breathing modal — short 2-minute breathing exercise to help calm down.
- 🎉 Celebration moments (confetti, gratitude notes) for positive moods.
- ⌨️ Keyboard & accessibility improvements — quick keybindings and better screen-reader notices.
- 🧾 Advanced history features — filter by mood/date, export/import JSON, per-entry export, delete entries, and more.

## 💻 Technical Stack

- **HTML5**: Semantic structure
- **CSS3**: Modern styling with gradients, animations, and responsive design
- **Vanilla JavaScript**: Clean, efficient client-side logic
- **Chart.js**: Beautiful data visualization
- **LocalStorage**: Client-side data persistence

## 🎵 Music search & YouTube integration (optional)

The music panel supports both the iTunes Search API (no setup needed) and the YouTube Data API (optional, better coverage for movies and regional music). When a YouTube API key is provided via the app UI it will query YouTube for videos and allow embedded playback.

How to connect YouTube (from the app):
1. Open the music panel (use Log Mood → Sad/Awful or click Play calming music).
2. Click "Connect YouTube" and paste your YouTube Data API v3 key when prompted. The app saves the key locally in your browser (localStorage) and uses it only client-side to fetch search results and embed previews. It is not included in the repository or sent to any external server by the app.

Notes:
- YouTube and iTunes previews depend on each provider — some tracks may not have a preview available. The app filters for playable previews where possible.
- If you prefer a server-side setup to keep API keys private (recommended for production), I can help create a small proxy endpoint later.

## 📱 Responsive Design

The application is fully responsive and works seamlessly on:
- Desktop computers
- Tablets
- Mobile phones

## 🎨 Features in Detail

### Mood Logging Interface
- Large, clickable mood buttons with emoji
- Visual selection feedback
- Optional text area for notes
- Success confirmation messages

### Insights Dashboard
- Current status card with latest mood
- Statistics grid with key metrics
- Trend analysis (📈 Improving, ➡️ Stable, 📉 Declining)
- Color-coded tips section

### History View
- Reverse chronological order (newest first)
- Each entry shows mood, date, time, and notes
- Hover effects for better UX
- Clear all option with confirmation

### Mood Chart
- Line graph with smooth curves
- Last 10 entries displayed
- Y-axis labeled with mood names
- Interactive tooltips

## 🔒 Privacy & Data

- **100% Local Storage**: All your mood data stays on your device
- **No Server**: No data is sent to any server
- **No Tracking**: No analytics or tracking scripts
- **Complete Control**: Clear your data anytime

## 🎯 Use Cases

- Daily mood tracking and journaling
- Mental health awareness
- Identifying emotional patterns
- Stress and anxiety monitoring
- Personal wellness tracking
- Therapy companion tool

## 🌟 Tips for Best Results

1. **Be Consistent**: Log your mood daily for better insights
2. **Add Notes**: Context helps you understand patterns later
3. **Review Regularly**: Check your history and chart weekly
4. **Act on Tips**: Try implementing the personalized suggestions
5. **Be Honest**: Authentic logging leads to better self-awareness

## 🛠️ Future Enhancement Ideas

- Export mood data to CSV
- Set reminders for daily logging
- More granular mood options
- Dark mode toggle
- Mood categories (work, personal, health)
- Weekly/monthly summary reports
- Sharing capabilities (optional)
- Merge results across providers (YouTube / Spotify / iTunes) into a single, intelligent results list
- Persist chat transcripts and favorite songs locally
- Optional server-side proxy to keep API keys private for production deployments

## 📄 License

This project is open source and available for personal use.

## 🤝 Contributing

Feel free to fork, modify, and enhance this project for your needs!

---

**Start tracking your emotional wellness today! 🌈**

