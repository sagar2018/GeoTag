// Global state
let images = [];
let currentImageIndex = 0;
let map = null;
let marker = null;

// DOM Elements
const uploadBox = document.getElementById('uploadBox');
const fileInput = document.getElementById('fileInput');
const uploadSection = document.getElementById('uploadSection');
const editorSection = document.getElementById('editorSection');
const imageList = document.getElementById('imageList');
const imageCount = document.getElementById('imageCount');
const currentImagePreview = document.getElementById('currentImagePreview');
const currentImageName = document.getElementById('currentImageName');
const loadingOverlay = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');

// Form inputs
const latInput = document.getElementById('latInput');
const lngInput = document.getElementById('lngInput');
const altitudeInput = document.getElementById('altitude');
const imageDescription = document.getElementById('imageDescription');
const copyrightInput = document.getElementById('copyright');
const dateTimeInput = document.getElementById('dateTime');
const artistInput = document.getElementById('artist');

// Buttons
const backBtn = document.getElementById('backBtn');
const updateLocationBtn = document.getElementById('updateLocationBtn');
const writeExifBtn = document.getElementById('writeExifBtn');
const applyToAllBtn = document.getElementById('applyToAllBtn');
const downloadBtn = document.getElementById('downloadBtn');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const addMoreBtn = document.getElementById('addMoreBtn');
const addMoreInput = document.getElementById('addMoreInput');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    initializeGoogleMap();
});

// Event Listeners
function initializeEventListeners() {
    // Upload box click
    uploadBox.addEventListener('click', () => fileInput.click());
    
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop
    uploadBox.addEventListener('dragover', handleDragOver);
    uploadBox.addEventListener('dragleave', handleDragLeave);
    uploadBox.addEventListener('drop', handleDrop);
    
    // Back button
    backBtn.addEventListener('click', () => {
        uploadSection.style.display = 'block';
        editorSection.style.display = 'none';
    });
    
    // Update location button
    updateLocationBtn.addEventListener('click', updateMarkerFromInputs);
    
    // Write EXIF button
    writeExifBtn.addEventListener('click', writeExifData);
    
    // Apply to All button
    applyToAllBtn.addEventListener('click', applyToAllImages);
    
    // Download buttons
    downloadBtn.addEventListener('click', downloadCurrentImage);
    downloadAllBtn.addEventListener('click', downloadAllImages);
    
    // Add more images button
    addMoreBtn.addEventListener('click', () => addMoreInput.click());
    addMoreInput.addEventListener('change', handleAddMoreFiles);
    
    // Coordinate inputs - update map on Enter
    latInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') updateMarkerFromInputs();
    });
    lngInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') updateMarkerFromInputs();
    });
}

// Drag and drop handlers
function handleDragOver(e) {
    e.preventDefault();
    uploadBox.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    uploadBox.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    uploadBox.classList.remove('drag-over');
    const files = Array.from(e.dataTransfer.files).filter(file => 
        file.type.startsWith('image/') || file.name.toLowerCase().endsWith('.heic')
    );
    if (files.length > 0) {
        processFiles(files);
    }
}

// File selection handler
function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
        processFiles(files);
    }
}

// Process uploaded files
async function processFiles(files) {
    showLoading('Processing images...');
    
    try {
        for (const file of files) {
            await processImage(file);
        }
        
        if (images.length > 0) {
            uploadSection.style.display = 'none';
            editorSection.style.display = 'block';
            renderImageList();
            selectImage(0);
        }
    } catch (error) {
        console.error('Error processing files:', error);
    } finally {
        hideLoading();
        fileInput.value = ''; // Reset input
    }
}

// Handle adding more files to existing list
async function handleAddMoreFiles(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    showLoading('Adding more images...');
    
    try {
        const previousCount = images.length;
        
        for (const file of files) {
            await processImage(file);
        }
        
        if (images.length > previousCount) {
            renderImageList();
            // Keep current selection or select first new image
            if (currentImageIndex < 0) {
                selectImage(previousCount);
            }
        }
    } catch (error) {
        console.error('Error adding more files:', error);
    } finally {
        hideLoading();
        addMoreInput.value = ''; // Reset input
    }
}

// Process individual image
async function processImage(file) {
    let processedFile = file;
    
    // Convert HEIC to JPEG if needed
    if (file.type === 'image/heic' || file.name.toLowerCase().endsWith('.heic')) {
        try {
            const convertedBlob = await heic2any({
                blob: file,
                toType: 'image/jpeg',
                quality: 0.9
            });
            processedFile = new File([convertedBlob], file.name.replace(/\.heic$/i, '.jpg'), {
                type: 'image/jpeg'
            });
        } catch (error) {
            console.error('HEIC conversion error:', error);
            return;
        }
    }
    
    // Read image data
    const dataUrl = await readFileAsDataURL(processedFile);
    
    // Extract EXIF data
    const exifData = await extractExifData(dataUrl);
    
    // Set default values if EXIF data is missing
    const defaultLat = 22.599368;
    const defaultLng = 72.817903;
    const defaultDescription = 'CSPIT (Mech/Civil/Computer/IT)';
    const defaultCopyright = '@ 2025 KDPIT';
    // Format: YYYY-MM-DDTHH:MM (for datetime-local input)
    const defaultDateTime = '2025-12-17T09:45';

    let gps = exifData.gps || null;
    let description = exifData.description || '';
    let copyright = exifData.copyright || '';
    let dateTime = exifData.dateTime || '';
    let artist = exifData.artist || '';
    let altitude = exifData.altitude || '';

    // If no GPS, set default
    if (!gps) {
        gps = { latitude: defaultLat, longitude: defaultLng };
    }
    if (!description) description = defaultDescription;
    if (!copyright) copyright = defaultCopyright;
    if (!dateTime) dateTime = defaultDateTime;

    const imageObj = {
        id: Date.now() + Math.random(),
        file: processedFile,
        originalFile: file,
        dataUrl: dataUrl,
        name: file.name,
        exif: exifData,
        gps: gps,
        metadata: {
            description: description,
            copyright: copyright,
            dateTime: dateTime,
            artist: artist,
            altitude: altitude
        },
        modified: false,
        processed: false
    };

    images.push(imageObj);
}

// Read file as Data URL
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Extract EXIF data from image
function extractExifData(dataUrl) {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = function() {
            EXIF.getData(img, function() {
                const allTags = EXIF.getAllTags(this);
                
                const exifData = {
                    description: allTags.ImageDescription || '',
                    copyright: allTags.Copyright || '',
                    artist: allTags.Artist || '',
                    dateTime: allTags.DateTime || allTags.DateTimeOriginal || '',
                    altitude: allTags.GPSAltitude || ''
                };
                
                // Extract GPS data
                const lat = allTags.GPSLatitude;
                const latRef = allTags.GPSLatitudeRef;
                const lng = allTags.GPSLongitude;
                const lngRef = allTags.GPSLongitudeRef;
                
                if (lat && lng) {
                    exifData.gps = {
                        latitude: convertDMSToDD(lat, latRef),
                        longitude: convertDMSToDD(lng, lngRef)
                    };
                }
                
                resolve(exifData);
            });
        };
        img.onerror = () => resolve({});
        img.src = dataUrl;
    });
}

// Convert DMS (Degrees, Minutes, Seconds) to Decimal Degrees
function convertDMSToDD(dms, ref) {
    if (!dms || !Array.isArray(dms) || dms.length < 3) return null;
    const degrees = dms[0];
    const minutes = dms[1];
    const seconds = dms[2];
    let dd = degrees + minutes / 60 + seconds / 3600;
    if (ref === 'S' || ref === 'W') {
        dd = -dd;
    }
    return dd;
}

// Convert Decimal Degrees to DMS
function convertDDToDMS(dd) {
    const absolute = Math.abs(dd);
    const degrees = Math.floor(absolute);
    const minutesNotTruncated = (absolute - degrees) * 60;
    const minutes = Math.floor(minutesNotTruncated);
    const seconds = ((minutesNotTruncated - minutes) * 60).toFixed(4);
    return [degrees, minutes, parseFloat(seconds)];
}

// Render image list
function renderImageList() {
    imageList.innerHTML = '';
    imageCount.textContent = images.length;
    
    images.forEach((img, index) => {
        const item = document.createElement('div');
        item.className = 'image-item';
        if (index === currentImageIndex) {
            item.classList.add('active');
        }
        
        const thumbnail = document.createElement('img');
        thumbnail.src = img.dataUrl;
        
        const info = document.createElement('div');
        info.className = 'image-item-info';
        
        const name = document.createElement('div');
        name.className = 'image-item-name';
        name.textContent = img.name;
        name.title = img.name;
        
        const status = document.createElement('div');
        status.className = 'image-item-status';
        if (img.processed) {
            status.textContent = '✓ Tagged';
            status.classList.add('tagged');
        } else if (img.gps) {
            status.textContent = 'Has GPS';
        } else {
            status.textContent = 'No GPS';
        }
        
        info.appendChild(name);
        info.appendChild(status);
        item.appendChild(thumbnail);
        item.appendChild(info);
        
        // Add remove button
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-image-btn';
        removeBtn.innerHTML = '×';
        removeBtn.title = 'Remove image';
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            removeImage(index);
        });
        item.appendChild(removeBtn);
        
        item.addEventListener('click', () => selectImage(index));
        imageList.appendChild(item);
    });
}

// Remove image from list
function removeImage(index) {
    if (!confirm(`Remove "${images[index].name}" from the list?`)) {
        return;
    }
    
    images.splice(index, 1);
    
    // Handle current image index adjustment
    if (images.length === 0) {
        // No images left, go back to upload
        uploadSection.style.display = 'block';
        editorSection.style.display = 'none';
        currentImageIndex = 0;
    } else {
        // Adjust current index if needed
        if (currentImageIndex >= images.length) {
            currentImageIndex = images.length - 1;
        }
        selectImage(currentImageIndex);
    }
    
    renderImageList();
}

// Update banner overlay with location information
function updateBannerOverlay() {
    const img = images[currentImageIndex];
    const banner = document.getElementById('bannerOverlay');
    if (banner && img) {
        if (img.gps) {
            // Format location banner like GPS Map Camera
            const locationName = img.metadata.description || 'Location';
            const lat = img.gps.latitude.toFixed(6);
            const lng = img.gps.longitude.toFixed(6);
            const dateTime = img.metadata.dateTime ? formatBannerDateTime(img.metadata.dateTime) : '';
            
            banner.innerHTML = `
                <div style="text-align:left;padding:8px 15px;line-height:1.4;">
                    <div style="font-size:1.1rem;font-weight:600;margin-bottom:4px;">${locationName}</div>
                    <div style="font-size:0.85rem;opacity:0.95;">Lat ${lat}° Long ${lng}°</div>
                    ${dateTime ? `<div style="font-size:0.8rem;opacity:0.9;margin-top:2px;">${dateTime}</div>` : ''}
                </div>
            `;
            banner.style.display = 'block';
        } else {
            banner.style.display = 'none';
        }
    }
}

// Format date/time for banner display
function formatBannerDateTime(dtLocal) {
    if (!dtLocal) return '';
    try {
        const dt = new Date(dtLocal);
        const formatted = dt.toLocaleString('en-IN', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
        });
        return formatted + ' GMT +5:30';
    } catch (e) {
        return dtLocal;
    }
}

// Get address from coordinates using reverse geocoding
async function getAddressFromCoordinates(lat, lng) {
    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
            {
                headers: {
                    'User-Agent': 'GeoTag Editor'
                }
            }
        );
        
        if (!response.ok) {
            throw new Error('Geocoding failed');
        }
        
        const data = await response.json();
        
        if (data && data.address) {
            const addr = data.address;
            // Build address string
            const parts = [];
            
            if (addr.road || addr.street) parts.push(addr.road || addr.street);
            if (addr.suburb || addr.neighbourhood) parts.push(addr.suburb || addr.neighbourhood);
            if (addr.city || addr.town || addr.village) parts.push(addr.city || addr.town || addr.village);
            if (addr.state) parts.push(addr.state);
            if (addr.postcode) parts.push(addr.postcode);
            if (addr.country) parts.push(addr.country);
            
            return parts.join(', ');
        }
        
        return 'Address not found';
    } catch (error) {
        console.error('Geocoding error:', error);
        return 'Address unavailable';
    }
}

// Load OpenStreetMap tile
async function loadTile(x, y, zoom) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        // Use OSM tile server
        img.src = `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
        // Timeout after 5 seconds
        setTimeout(() => resolve(null), 5000);
    });
}

// Add visual geo tag overlay to image
async function addGeoTagOverlay(imageObj) {
    return new Promise(async (resolve, reject) => {
        try {
            const img = new Image();
            img.onload = async function() {
                // Create canvas
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                
                // Draw original image
                ctx.drawImage(img, 0, 0);
                
                // Get location info
                const lat = imageObj.gps.latitude;
                const lng = imageObj.gps.longitude;
                const placeName = imageObj.metadata.description || 'Location';
                
                // Get address from coordinates
                const address = await getAddressFromCoordinates(lat, lng);
                
                // Format date/time with GMT
                let dateTimeStr = '';
                if (imageObj.metadata.dateTime) {
                    try {
                        const dt = new Date(imageObj.metadata.dateTime);
                        const day = String(dt.getDate()).padStart(2, '0');
                        const month = String(dt.getMonth() + 1).padStart(2, '0');
                        const year = dt.getFullYear();
                        let hours = dt.getHours();
                        const minutes = String(dt.getMinutes()).padStart(2, '0');
                        const ampm = hours >= 12 ? 'PM' : 'AM';
                        hours = hours % 12 || 12;
                        const hoursStr = String(hours).padStart(2, '0');
                        dateTimeStr = `${day}/${month}/${year} ${hoursStr}:${minutes} ${ampm} GMT +05:30`;
                    } catch (e) {
                        dateTimeStr = '';
                    }
                }
                
                // Calculate overlay height and position
                const overlayHeight = 150;
                const overlayY = canvas.height - overlayHeight;
                
                // Draw semi-transparent overlay background
                const gradient = ctx.createLinearGradient(0, overlayY, 0, canvas.height);
                gradient.addColorStop(0, 'rgba(0, 0, 0, 0.6)');
                gradient.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
                ctx.fillStyle = gradient;
                ctx.fillRect(0, overlayY, canvas.width, overlayHeight);
                
                // Create map thumbnail using OpenStreetMap tiles
                const mapSize = 140;
                const mapPadding = 5;
                const zoom = 16; // Increased zoom for better precision
                
                // Calculate tile coordinates for the center
                const scale = Math.pow(2, zoom);
                const worldX = (lng + 180) / 360 * scale;
                const worldY = (1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * scale;
                
                const centerTileX = Math.floor(worldX);
                const centerTileY = Math.floor(worldY);
                
                // Pixel offset within the center tile
                const offsetX = (worldX - centerTileX) * 256;
                const offsetY = (worldY - centerTileY) * 256;
                
                // Create a mini canvas for the map
                const mapCanvas = document.createElement('canvas');
                mapCanvas.width = mapSize;
                mapCanvas.height = mapSize;
                const mapCtx = mapCanvas.getContext('2d');
                
                // Fill background
                mapCtx.fillStyle = '#aad3df';
                mapCtx.fillRect(0, 0, mapSize, mapSize);
                
                // Load surrounding tiles
                const tilePromises = [];
                for (let dx = -1; dx <= 1; dx++) {
                    for (let dy = -1; dy <= 1; dy++) {
                        tilePromises.push(loadTile(centerTileX + dx, centerTileY + dy, zoom));
                    }
                }
                
                const tiles = await Promise.all(tilePromises);
                
                // Calculate starting position to center the marker
                const startX = mapSize / 2 - offsetX;
                const startY = mapSize / 2 - offsetY;
                
                // Draw tiles centered on the location
                let tileIndex = 0;
                for (let dx = -1; dx <= 1; dx++) {
                    for (let dy = -1; dy <= 1; dy++) {
                        if (tiles[tileIndex]) {
                            const tileX = startX + dx * 256;
                            const tileY = startY + dy * 256;
                            mapCtx.drawImage(tiles[tileIndex], tileX, tileY, 256, 256);
                        }
                        tileIndex++;
                    }
                }
                
                // Draw red marker pin at exact center
                const markerX = mapSize / 2;
                const markerY = mapSize / 2;
                
                // Draw marker shadow
                mapCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
                mapCtx.beginPath();
                mapCtx.ellipse(markerX, markerY + 2, 6, 3, 0, 0, 2 * Math.PI);
                mapCtx.fill();
                
                // Draw marker pin
                mapCtx.fillStyle = '#FF0000';
                mapCtx.strokeStyle = '#FFFFFF';
                mapCtx.lineWidth = 2;
                
                // Pin circle
                mapCtx.beginPath();
                mapCtx.arc(markerX, markerY - 12, 8, 0, 2 * Math.PI);
                mapCtx.fill();
                mapCtx.stroke();
                
                // Pin point
                mapCtx.fillStyle = '#FF0000';
                mapCtx.beginPath();
                mapCtx.moveTo(markerX, markerY);
                mapCtx.lineTo(markerX - 6, markerY - 8);
                mapCtx.lineTo(markerX + 6, markerY - 8);
                mapCtx.closePath();
                mapCtx.fill();
                
                // Draw white border around map
                mapCtx.strokeStyle = '#FFFFFF';
                mapCtx.lineWidth = 3;
                mapCtx.strokeRect(0, 0, mapSize, mapSize);
                
                // Draw "Google" watermark to match reference
                mapCtx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                mapCtx.fillRect(5, mapSize - 20, 50, 15);
                mapCtx.font = 'bold 10px Arial';
                mapCtx.fillStyle = '#000000';
                mapCtx.fillText('Google', 10, mapSize - 8);
                
                // Draw map thumbnail on the main canvas
                ctx.drawImage(mapCanvas, mapPadding, overlayY + mapPadding, mapSize, mapSize);
                
                const textStartX = mapSize + mapPadding + 15;
                
                // Text settings
                ctx.fillStyle = '#FFFFFF';
                ctx.textAlign = 'left';
                
                let yPos = overlayY + 25;
                
                // Place name (larger, bold)
                ctx.font = 'bold 28px Arial';
                ctx.fillText(placeName, textStartX, yPos);
                yPos += 35;
                
                // Address
                ctx.font = '18px Arial';
                const maxWidth = canvas.width - textStartX - 20;
                const addressLines = wrapText(ctx, address, maxWidth);
                for (const line of addressLines.slice(0, 2)) { // Max 2 lines for address
                    ctx.fillText(line, textStartX, yPos);
                    yPos += 24;
                }
                
                // Coordinates
                ctx.font = '18px Arial';
                ctx.fillText(`Lat ${lat.toFixed(6)}° Long ${lng.toFixed(6)}°`, textStartX, yPos);
                yPos += 24;
                
                // Date/Time with GMT
                if (dateTimeStr) {
                    ctx.font = '16px Arial';
                    ctx.fillText(dateTimeStr, textStartX, yPos);
                }
                
                // Convert canvas to data URL
                const newDataUrl = canvas.toDataURL('image/jpeg', 0.95);
                resolve(newDataUrl);
            };
            
            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = imageObj.dataUrl;
        } catch (error) {
            reject(error);
        }
    });
}

// Helper function to wrap text
function wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = words[0];
    
    for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const width = ctx.measureText(currentLine + ' ' + word).width;
        if (width < maxWidth) {
            currentLine += ' ' + word;
        } else {
            lines.push(currentLine);
            currentLine = word;
        }
    }
    lines.push(currentLine);
    return lines;
}

// Select image
function selectImage(index) {
    currentImageIndex = index;
    const img = images[index];
    
    // Update preview
    currentImagePreview.src = img.dataUrl;
    currentImageName.textContent = img.name;
    
    // Update metadata form
    imageDescription.value = img.metadata.description;
    copyrightInput.value = img.metadata.copyright;
    artistInput.value = img.metadata.artist;
    altitudeInput.value = img.metadata.altitude;
    
    // Update date/time
    if (img.metadata.dateTime) {
        const dt = parseDateTimeString(img.metadata.dateTime);
        if (dt) {
            dateTimeInput.value = dt;
        }
    } else {
        dateTimeInput.value = '';
    }
    
        // Update GPS display and inputs
        if (img.gps) {
            latInput.value = img.gps.latitude.toFixed(6);
            lngInput.value = img.gps.longitude.toFixed(6);
            // Update map
            updateMapMarker(img.gps.latitude, img.gps.longitude);
        } else {
            // Use new default values
            const defaultLat = 22.599368;
            const defaultLng = 72.817903;
            latInput.value = defaultLat.toFixed(6);
            lngInput.value = defaultLng.toFixed(6);
            updateMapMarker(defaultLat, defaultLng);
    }
    
    // Update download button state
    downloadBtn.disabled = !img.processed;
    
    // Update list highlighting
    renderImageList();
}

// Parse date/time string to HTML datetime-local format
function parseDateTimeString(dtStr) {
    try {
        // Check if already in HTML format (YYYY-MM-DDTHH:MM)
        if (dtStr.includes('T') && dtStr.includes('-')) {
            return dtStr;
        }
        
        // EXIF format: "YYYY:MM:DD HH:MM:SS"
        const parts = dtStr.split(' ');
        if (parts.length === 2) {
            const datePart = parts[0].replace(/:/g, '-');
            const timePart = parts[1].substring(0, 5); // Take only HH:MM
            return `${datePart}T${timePart}`;
        }
    } catch (e) {
        console.error('Error parsing date:', e);
    }
    return '';
}

// Format datetime-local to EXIF format
function formatDateTimeForExif(dtLocal) {
    if (!dtLocal) return '';
    // Convert "YYYY-MM-DDTHH:MM" to "YYYY:MM:DD HH:MM:SS"
    const parts = dtLocal.split('T');
    if (parts.length === 2) {
        const datePart = parts[0].replace(/-/g, ':');
        const timePart = parts[1] + ':00'; // Add seconds
        return `${datePart} ${timePart}`;
    }
    return '';
}

// Initialize Google Map iframe
function initializeGoogleMap() {
    // Update map when coordinates change
    function updateGoogleMap(lat, lng) {
        const iframe = document.getElementById('googleMapIframe');
        if (iframe) {
            iframe.src = `https://www.google.com/maps?q=${lat},${lng}&hl=es;z=16&output=embed`;
        }
    }

    // Listen for coordinate input changes
    latInput.addEventListener('change', () => {
        const lat = parseFloat(latInput.value);
        const lng = parseFloat(lngInput.value);
        if (!isNaN(lat) && !isNaN(lng)) {
            updateGoogleMap(lat, lng);
        }
    });
    lngInput.addEventListener('change', () => {
        const lat = parseFloat(latInput.value);
        const lng = parseFloat(lngInput.value);
        if (!isNaN(lat) && !isNaN(lng)) {
            updateGoogleMap(lat, lng);
        }
    });

    // Also update map when selecting a new image
    const origSelectImage = selectImage;
    window.selectImage = function(index) {
        origSelectImage(index);
        const img = images[index];
        if (img && img.gps) {
            updateGoogleMap(img.gps.latitude, img.gps.longitude);
        }
    };
}

// Update map marker position (no-op for Google Maps embed)
function updateMapMarker(lat, lng) {
    // Google Maps embed is updated via initializeGoogleMap
}

// Update marker from coordinate inputs
function updateMarkerFromInputs() {
    const lat = parseFloat(latInput.value);
    const lng = parseFloat(lngInput.value);
    
    if (isNaN(lat) || isNaN(lng)) {
        return;
    }
    
    if (lat < -90 || lat > 90) {
        return;
    }
    
    if (lng < -180 || lng > 180) {
        return;
    }
    
    updateMapMarker(lat, lng);
    
    // Update current image GPS
    if (images[currentImageIndex]) {
        images[currentImageIndex].gps = {
            latitude: lat,
            longitude: lng
        };
        images[currentImageIndex].modified = true;
    }
}

// Write EXIF data to current image
async function writeExifData() {
    const img = images[currentImageIndex];
    if (!img) return;
    
    showLoading('Adding geo tag overlay and writing EXIF data...');
    
    try {
        // Update metadata from form
        img.metadata.description = imageDescription.value;
        img.metadata.copyright = copyrightInput.value;
        img.metadata.artist = artistInput.value;
        img.metadata.altitude = altitudeInput.value;
        img.metadata.dateTime = dateTimeInput.value;
        
        // Ensure GPS data is set
        if (!img.gps) {
            const lat = parseFloat(latInput.value);
            const lng = parseFloat(lngInput.value);
            if (!isNaN(lat) && !isNaN(lng)) {
                img.gps = { latitude: lat, longitude: lng };
            }
        }
        
        // Add visual geo tag overlay to image
        const overlayDataUrl = await addGeoTagOverlay(img);
        
        // Update image data URL with overlay
        img.dataUrl = overlayDataUrl;
        
        // Process the image with EXIF data
        const processedDataUrl = await embedExifData(img);
        
        // Convert data URL to blob
        const blob = await fetch(processedDataUrl).then(r => r.blob());
        img.processedBlob = blob;
        img.processed = true;
        img.processedDataUrl = processedDataUrl;
        
        // Update UI
        downloadBtn.disabled = false;
        renderImageList();
        
        // Update preview to show processed image
        currentImagePreview.src = img.dataUrl;
    } catch (error) {
        console.error('Error writing EXIF:', error);
    } finally {
        hideLoading();
    }
}

// Apply GPS and metadata to all images
async function applyToAllImages() {
    if (images.length === 0) return;
    
    if (!confirm(`Apply current GPS location and metadata to all ${images.length} images?`)) {
        return;
    }
    
    showLoading(`Processing ${images.length} images...`);
    
    try {
        // Get current form values
        const lat = parseFloat(latInput.value);
        const lng = parseFloat(lngInput.value);
        const description = imageDescription.value;
        const copyright = copyrightInput.value;
        const artist = artistInput.value;
        const altitude = altitudeInput.value;
        const dateTime = dateTimeInput.value;
        
        if (isNaN(lat) || isNaN(lng)) {
            return;
        }
        
        let successCount = 0;
        let failCount = 0;
        
        // Process each image
        for (let i = 0; i < images.length; i++) {
            try {
                const img = images[i];
                
                // Update metadata
                img.metadata.description = description;
                img.metadata.copyright = copyright;
                img.metadata.artist = artist;
                img.metadata.altitude = altitude;
                img.metadata.dateTime = dateTime;
                
                // Update GPS
                img.gps = { latitude: lat, longitude: lng };
                img.modified = true;
                
                // Add visual geo tag overlay
                const overlayDataUrl = await addGeoTagOverlay(img);
                img.dataUrl = overlayDataUrl;
                
                // Embed EXIF data
                const processedDataUrl = await embedExifData(img);
                
                // Convert to blob
                const blob = await fetch(processedDataUrl).then(r => r.blob());
                img.processedBlob = blob;
                img.processed = true;
                img.processedDataUrl = processedDataUrl;
                
                successCount++;
                loadingText.textContent = `Processing ${i + 1}/${images.length} images...`;
            } catch (error) {
                console.error(`Error processing image ${i}:`, error);
                failCount++;
            }
        }
        
        // Reset to first image
        selectImage(0);
        renderImageList();
    } catch (error) {
        console.error('Error applying to all images:', error);
    } finally {
        hideLoading();
    }
}

// Embed EXIF data into image
async function embedExifData(imageObj) {
    return new Promise((resolve, reject) => {
        try {
            const dataUrl = imageObj.dataUrl;
            
            // Get existing EXIF data or create new
            let exifObj = {};
            try {
                exifObj = piexif.load(dataUrl);
            } catch (e) {
                exifObj = {
                    "0th": {},
                    "Exif": {},
                    "GPS": {},
                    "Interop": {},
                    "1st": {},
                    "thumbnail": null
                };
            }
            

            
            if (imageObj.metadata.dateTime) {
                const exifDateTime = formatDateTimeForExif(imageObj.metadata.dateTime);
                if (exifDateTime) {
                    exifObj["0th"][piexif.ImageIFD.DateTime] = exifDateTime;
                    exifObj.Exif[piexif.ExifIFD.DateTimeOriginal] = exifDateTime;
                    exifObj.Exif[piexif.ExifIFD.DateTimeDigitized] = exifDateTime;
                }
            }
            
            // Dump EXIF data
            const exifBytes = piexif.dump(exifObj);
            
            // Insert EXIF into image
            const newDataUrl = piexif.insert(exifBytes, dataUrl);
            
            resolve(newDataUrl);
        } catch (error) {
            reject(error);
        }
    });
}

// Download current image
function downloadCurrentImage() {
    const img = images[currentImageIndex];
    if (!img || !img.processed) {
        return;
    }
    
    downloadImage(img.processedBlob, img.name);
}

// Download all processed images
async function downloadAllImages() {
    const processedImages = images.filter(img => img.processed);
    
    if (processedImages.length === 0) {
        alert('No processed images to download. Please write EXIF data first.');
        return;
    }
    
    showLoading(`Downloading ${processedImages.length} images...`);
    
    try {
        for (let i = 0; i < processedImages.length; i++) {
            const img = processedImages[i];
            await new Promise(resolve => setTimeout(resolve, 100)); // Small delay between downloads
            downloadImage(img.processedBlob, img.name);
        }
    } finally {
        hideLoading();
    }
}

// Download helper function
function downloadImage(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Show loading overlay
function showLoading(message = 'Processing...') {
    loadingText.textContent = message;
    loadingOverlay.style.display = 'flex';
}

// Hide loading overlay
function hideLoading() {
    loadingOverlay.style.display = 'none';
}
