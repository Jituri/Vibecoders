# 🚀 Quick Launch Guide - MoodTracker

## How to Run the Application

### Option 1: Direct File Opening (Simplest)
1. Navigate to the project folder: `D:\Projects\Vibecoders`
2. Double-click on `index.html`
3. The app will open in your default web browser
4. Start tracking your mood immediately!

### Option 2: Using Live Server (Recommended for Development)
If you have VS Code with Live Server extension:
1. Open the project folder in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"
4. App will open with auto-reload on changes

### Option 3: Python Simple Server
If you have Python installed:
```bash
# Navigate to project directory
cd D:\Projects\Vibecoders

# Python 3.x
python -m http.server 8000

# Then open browser to: http://localhost:8000
```

### Option 4: Node.js HTTP Server
If you have Node.js installed:
```bash
# Install http-server globally (one-time)
npm install -g http-server

# Run server
http-server -p 8000

# Then open browser to: http://localhost:8000
```

## ✅ What to Expect

When you open the application, you'll see:
- 🌈 **Beautiful gradient header** with "MoodTracker" title
- 📱 **Four navigation tabs**: Log Mood, Insights, History, Mood Chart
- 😊 **Five mood options** with emoji: Amazing, Happy, Okay, Sad, Awful
- 📝 **Note field** to add context to your mood
- 💾 **Save button** to log your entry

## 📋 Quick Start Tutorial

### First Time Use:
1. **Log Your First Mood**
   - Click on the mood emoji that matches your feeling
   - Optionally add a note
   - Click "Save Mood Entry"

2. **View Instant Insights**
   - The app automatically switches to the "Insights" tab
   - See your current status and personalized tips

3. **Explore Features**
   - Click "History" to see all logged moods
   - Click "Mood Chart" to visualize trends (after logging 2+ entries)

## 🎯 Testing the Features

### Test Mood Logging:
- ✅ Select different mood emojis
- ✅ Add a note (optional)
- ✅ Save and watch for success message

### Test Insights:
- ✅ View statistics after logging moods
- ✅ Check trend analysis (needs 2+ entries)
- ✅ Read personalized tips

### Test History:
- ✅ View all logged moods
- ✅ See dates, times, and notes
- ✅ Test "Clear All History" (with confirmation)

### Test Chart:
- ✅ Log 2+ moods to see the chart
- ✅ Hover over points for details
- ✅ Watch the trend line

## 💡 Pro Tips

1. **Best Experience**: Use Chrome, Firefox, or Edge for full feature support
2. **Mobile Friendly**: Works great on phones and tablets
3. **Data Persistence**: Your data is saved automatically in browser storage
4. **Privacy**: All data stays on your device - no internet required after loading

## 🐛 Troubleshooting

### Chart Not Showing?
- Log at least 2 moods - the chart needs data to display

### Data Not Saving?
- Check if cookies/storage are enabled in browser settings
- Private/Incognito mode may clear data on close

### Styling Issues?
- Make sure `styles.css` is in the same folder as `index.html`
- Hard refresh the page (Ctrl+F5 or Cmd+Shift+R)

### Chart.js Not Loading?
- Requires internet connection for first load (CDN)
- All other features work offline

## 📁 Project Structure

```
D:\Projects\Vibecoders\
├── index.html          # Main HTML file (OPEN THIS)
├── styles.css          # All styling and animations
├── app.js             # Application logic
├── README.md          # Full documentation
└── LAUNCH_GUIDE.md    # This file
```

## 🎉 You're All Set!

Just open `index.html` and start tracking your emotional wellness journey!

**Need help?** Check the full README.md for detailed documentation.

