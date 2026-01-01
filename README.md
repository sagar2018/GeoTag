# GeoTag Editor

A powerful web-based tool for adding and editing geolocation data in images. Process your images entirely in the browser - no server uploads required!

## Features

✨ **Multiple Format Support**
- JPG/JPEG
- PNG
- WebP
- HEIC (automatically converted)

🗺️ **Interactive Mapping**
- Leaflet.js powered interactive map
- Drag-and-drop marker positioning
- Click to set location
- Manual coordinate entry (lat/long)

📝 **Complete EXIF Editing**
- GPS coordinates (latitude, longitude, altitude)
- Image description
- Copyright information
- Artist/Author name
- Date & Time
- And more!

📥 **Flexible Download Options**
- Download individual images
- Bulk download all processed images
- EXIF data embedded directly into files

🔒 **Privacy First**
- All processing happens locally in your browser
- No images uploaded to any server
- Complete data privacy

## How to Use

1. **Upload Images**
   - Click the upload box or drag and drop your images
   - Supports multiple files at once
   - Accepts JPG, PNG, WebP, and HEIC formats

2. **Set Location**
   - Use the interactive map to set your location:
     - Drag the marker to the desired location
     - Click anywhere on the map
     - Or manually enter latitude and longitude values
   - The map displays any existing GPS data from your images

3. **Add Metadata**
   - Fill in additional EXIF information:
     - Description
     - Copyright
     - Artist/Author
     - Date & Time
     - Altitude (in meters)

4. **Write EXIF Tags**
   - Click "Write EXIF Tags" to embed the metadata into the image
   - The GPS coordinates and all metadata fields are written to the image file

5. **Download**
   - Download individual images after processing
   - Or use "Download All" to get all processed images at once

## Technical Details

### Libraries Used
- **Leaflet.js** - Interactive maps
- **EXIF.js** - Reading EXIF data from images
- **piexifjs** - Writing EXIF data to images
- **heic2any** - HEIC to JPEG conversion

### Browser Compatibility
Works in all modern browsers that support:
- File API
- Canvas API
- ES6+ JavaScript

### GPS Data Format
- Coordinates stored in standard EXIF GPS format
- Latitude: -90 to +90 (North/South)
- Longitude: -180 to +180 (East/West)
- Altitude: meters above/below sea level

## Setup

Simply open `index.html` in a web browser. No build process or server required!

For development:
```bash
# Serve locally (optional)
python -m http.server 8000
# or
npx serve
```

Then open http://localhost:8000 in your browser.

## File Structure

```
GeoTag/
├── index.html       # Main HTML structure
├── styles.css       # Styling and responsive design
├── script.js        # Core application logic
└── README.md        # This file
```

## Features in Detail

### Image Upload
- Drag-and-drop interface
- Multiple file selection
- Format validation
- HEIC automatic conversion
- Thumbnail generation

### Map Integration
- OpenStreetMap tiles
- Draggable markers
- Click-to-place location
- Zoom controls
- Existing GPS data visualization

### EXIF Data
Reads existing EXIF data:
- GPS coordinates (if present)
- Date/Time information
- Artist and copyright
- Image description

Writes new EXIF data:
- GPS latitude/longitude (DMS format)
- GPS altitude
- Date and time stamps
- Copyright and artist info
- Image description

### User Interface
- Clean, modern design
- Responsive layout (mobile-friendly)
- Real-time preview
- Progress indicators
- Image list with status

## Privacy & Security

- **No Server Communication**: All processing happens in your browser
- **No Data Collection**: We don't collect, store, or transmit any data
- **Local Only**: Your images never leave your computer
- **Open Source**: All code is transparent and auditable

## Tips

1. **Better Accuracy**: Use the manual coordinate entry for precise GPS locations
2. **Batch Processing**: Upload all images at once, then edit each one individually
3. **Existing GPS Data**: Images with existing GPS data will automatically show their location on the map
4. **HEIC Files**: HEIC images are automatically converted to JPEG before processing

## Browser Requirements

- Modern browser (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
- JavaScript enabled
- ~50MB free memory for image processing

## Troubleshooting

**Images not loading?**
- Check file format (JPG, PNG, WebP, HEIC only)
- Ensure files aren't corrupted

**HEIC conversion failing?**
- Try converting to JPEG first using system tools

**Map not showing?**
- Check internet connection (needed for map tiles)
- Ensure JavaScript is enabled

**Download not working?**
- Click "Write EXIF Tags" before downloading
- Check browser download settings

## Credits

Built with:
- [Leaflet](https://leafletjs.com/) - Interactive maps
- [piexifjs](https://github.com/hMatoba/piexifjs) - EXIF manipulation
- [EXIF.js](https://github.com/exif-js/exif-js) - EXIF reading
- [heic2any](https://github.com/alexcorvi/heic2any) - HEIC conversion
- [OpenStreetMap](https://www.openstreetmap.org/) - Map tiles

## License

Free to use for personal and commercial projects.

---

**Note**: This tool processes images entirely in your browser. No images or data are uploaded to any server.
