# Assets Directory

## Alert Sound

The dashboard expects an alert sound file at `assets/alert.mp3`.

### Option 1: Add Your Own

Add any MP3 audio file as `alert.mp3`. Recommended:
- Short duration (0.5-2 seconds)
- Clear, attention-grabbing sound
- Not too loud or jarring

### Option 2: Use Web Audio API

If no audio file is present, the system falls back to a generated beep using the Web Audio API.

### Option 3: Free Sound Resources

Download free alert sounds from:
- **Freesound.org**: https://freesound.org/search/?q=alert
- **Zapsplat**: https://www.zapsplat.com/sound-effect-category/alarms-and-alerts/
- **Notification Sounds**: https://notificationsounds.com/

Search terms:
- "alert"
- "warning beep"
- "alarm short"
- "notification urgent"

### Testing Alert Sounds

1. Add your `alert.mp3` file here
2. Open the dashboard
3. Click anywhere on the page (required for browser autoplay)
4. Run the "SFO 2017" demo scenario
5. Sound should play when CRITICAL/CATASTROPHIC alerts appear

### Browser Compatibility

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Requires user interaction first
- Mobile: May require user gesture

### Troubleshooting

**No sound plays:**
1. Check if file exists: `assets/alert.mp3`
2. Check browser console for errors
3. Ensure audio format is supported (MP3 is universally supported)
4. Click page before demo runs (browser autoplay policy)
5. Check browser audio settings/volume

**Sound is too loud/soft:**
- Edit `alert_handler.js` line 142
- Change `gainNode.gain.setValueAtTime(0.3, ...)` to adjust volume (0.0-1.0)

### Alternative Format

If you prefer WAV or OGG:

Edit `index.html` line 216:
```html
<audio id="alert-sound" preload="auto">
    <source src="assets/alert.wav" type="audio/wav">
    <source src="assets/alert.ogg" type="audio/ogg">
    <source src="assets/alert.mp3" type="audio/mpeg">
</audio>
```

## Icons (Optional)

The `icons/` subdirectory is available for future icon assets.

Currently, the dashboard uses:
- Emoji icons (⚠️, 💀, 🚨, ℹ️)
- CSS-based graphics
- Canvas drawings

If you want to add custom icons:
1. Add PNG/SVG files to `icons/`
2. Reference in CSS or JS as needed
3. Update README with icon credits

## Future Assets

Planned additions:
- Airport diagrams (SVG)
- Weather icons
- Aircraft silhouettes
- Company logos
- Background patterns
