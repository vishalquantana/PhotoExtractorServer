import { useState, useRef } from 'react'
import { Upload, Image as ImageIcon, Download, FileText, Loader2 } from 'lucide-react'

// You might need to adjust this URL based on your backend port
const API_URL = 'http://localhost:8000';

function App() {
  const [file, setFile] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (selectedFile) => {
    if (selectedFile.type !== "application/pdf") {
      setError("Please upload a valid PDF file.");
      return;
    }
    setFile(selectedFile);
    setError(null);
    setImages([]); // Reset images on new file
  };

  const handleExtract = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);
    setImages([]);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_URL}/extract`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Error: ${response.statusText}`);
      }

      const data = await response.json();
      // Prepend API_URL to image paths if they are relative
      const processedImages = data.images.map(img => ({
        ...img,
        url: img.url.startsWith('http') ? img.url : `${API_URL}${img.url}`
      }));
      setImages(processedImages);
      
      if (processedImages.length === 0) {
        setError("No images found in this PDF.");
      }

    } catch (err) {
      console.error(err);
      setError("Failed to extract images. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const onButtonClick = () => {
    inputRef.current.click();
  };

  return (
    <div className="container">
      <header>
        <h1>PDF Extractor</h1>
        <p className="subtitle">Instantly extract high-quality images from any PDF document</p>
      </header>

      <div 
        className={`upload-area ${dragActive ? 'active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
      >
        <input 
          ref={inputRef}
          type="file" 
          className="file-input" 
          accept="application/pdf"
          onChange={handleChange}
        />
        {file ? (
          <div style={{ textAlign: 'center' }}>
            <FileText size={48} className="upload-icon" />
            <div className="upload-text">{file.name}</div>
            <div className="upload-subtext">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
          </div>
        ) : (
          <>
            <Upload size={48} className="upload-icon" />
            <div className="upload-text">Drop your PDF here</div>
            <div className="upload-subtext">or click to browse</div>
          </>
        )}
      </div>

      {error && <div className="error-msg">{error}</div>}

      {file && (
        <button 
          className="btn" 
          onClick={handleExtract} 
          disabled={loading}
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              Extracting...
            </>
          ) : (
            <>
              <ImageIcon size={20} />
              Extract Images
            </>
          )}
        </button>
      )}

      {images.length > 0 && (
        <div className="stats">
          Found {images.length} images
        </div>
      )}

      <div className="gallery">
        {images.map((img, idx) => (
          <div key={idx} className="image-card">
            <img src={img.url} alt={`Extracted ${idx}`} loading="lazy" />
            <div className="image-overlay">
              <span style={{ color: 'white', fontSize: '0.8rem' }}>Page {img.page}</span>
              <a 
                href={img.url} 
                download={`image-${idx}.${img.url.split('.').pop()}`}
                className="download-link"
                target="_blank"
                rel="noreferrer"
              >
                <Download size={16} /> Save
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default App
