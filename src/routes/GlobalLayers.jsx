import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { FaPause, FaPlay, FaArrowRight, FaArrowLeft, FaLayerGroup } from 'react-icons/fa'
import ReactDOMServer from 'react-dom/server'
import { Col, Container, Row, Button } from 'react-bootstrap'

import PM25 from '../assets/LayerImages/pm2.5.png'
import NO2 from '../assets/LayerImages/NO2.png'
import SO2 from '../assets/LayerImages/sulphur.png'

mapboxgl.accessToken = 'pk.eyJ1IjoibmVvYzIwMjMiLCJhIjoiY2x1aTBubHAwMjYzOTJqcGc2cGFhMHU2ciJ9.tFU9_qFCY02qCvfiPMPDUg'

const layers = [
    {
        name: 'Particulate Matter (PM2.5)',
        wms: 'https://eccharts.ecmwf.int/wms/?token=public&SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&FORMAT=image/png&TRANSPARENT=false&WIDTH=256&HEIGHT=256&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&LAYERS=composition_pm2p5',
        image: PM25
    },
    {
        name: 'Nitrogen Dioxide (NO2)',
        wms: 'https://eccharts.ecmwf.int/wms/?token=public&SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&FORMAT=image/png&TRANSPARENT=true&WIDTH=256&HEIGHT=256&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&LAYERS=composition_no2_850hpa',
        image: NO2
    },
    {
        name: 'Sulphur Dioxide (SO2)',
        wms: 'https://eccharts.ecmwf.int/wms/?token=public&SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&FORMAT=image/png&TRANSPARENT=true&WIDTH=256&HEIGHT=256&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&LAYERS=composition_so2_850hpa',
        image: SO2
    },
    {
        name: 'Ozone (O3)',
        wms: `https://eccharts.ecmwf.int/wms/?token=public&SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&FORMAT=image/png&TRANSPARENT=true&WIDTH=256&HEIGHT=256&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&LAYERS=composition_o3_850hpa`
        ,
        image: SO2
    }
]

const MAP_SOURCE_ID = 'airqualityraster'
const MAP_LAYER_ID = 'airqualityraster'

const mapStyles = [
    { label: 'Satellite', value: 'mapbox://styles/mapbox/standard-satellite' },
    { label: 'Streets', value: 'mapbox://styles/mapbox/streets-v12' },
    { label: 'Outdoors', value: 'mapbox://styles/mapbox/outdoors-v12' },
    { label: 'Light', value: 'mapbox://styles/mapbox/light-v11' },
    { label: 'Dark', value: 'mapbox://styles/mapbox/dark-v11' },
    { label: 'Navigation Day', value: 'mapbox://styles/mapbox/navigation-day-v1' },
    { label: 'Navigation Night', value: 'mapbox://styles/mapbox/navigation-night-v1' }
];

const GlobalLayers = () => {
    const mapRef = useRef(null)
    const intervalId = useRef(null)
    const userInteracting = useRef(false)
    const [isPlaying, setIsPlaying] = useState(true)
    const [is3D, setIs3D] = useState(true)
    const [currentLayer, setCurrentLayer] = useState(0)
    const [mapStyle, setMapStyle] = useState(mapStyles[0].value);
    const [setShowStyleDropdown] = useState(false);
    const isPlayingRef = useRef(isPlaying)

    // Keep isPlayingRef in sync with isPlaying
    useEffect(() => {
        isPlayingRef.current = isPlaying
    }, [isPlaying])

    // Create the map only once
    useEffect(() => {
        const map = new mapboxgl.Map({
            container: 'global-layers-map',
            style: mapStyle,
            zoom: 1.5,
            center: [73.0479, 33.6844],
            projection: is3D ? 'globe' : 'mercator'
        })

        mapRef.current = map

        // Controls
        map.addControl(new mapboxgl.NavigationControl(), 'top-right')
        map.addControl(new mapboxgl.FullscreenControl(), 'top-left')

        let playPauseButton = null

        map.on('load', () => {
            // Add initial raster source/layer
            if (!map.getSource(MAP_SOURCE_ID)) {
                map.addSource(MAP_SOURCE_ID, {
                    type: 'raster',
                    tiles: [layers[currentLayer].wms],
                    tileSize: 128
                })
            }
            if (!map.getLayer(MAP_LAYER_ID)) {
                map.addLayer({
                    id: MAP_LAYER_ID,
                    type: 'raster',
                    source: MAP_SOURCE_ID,
                    paint: { 'raster-opacity': 0.85 }
                })
            }
            map.setLayoutProperty(MAP_LAYER_ID, 'visibility', 'visible')

            // Play/Pause Button
            const togglePlayPause = () => {
                setIsPlaying(prev => {
                    const next = !prev
                    if (playPauseButton) {
                        playPauseButton.innerHTML = ReactDOMServer.renderToString(next ? <FaPause /> : <FaPlay />)
                    }
                    if (!next) userInteracting.current = false
                    return next
                })
            }
            playPauseButton = document.createElement('button')
            playPauseButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-play-pause'
            playPauseButton.type = 'button'
            playPauseButton.onclick = togglePlayPause
            playPauseButton.innerHTML = ReactDOMServer.renderToString(isPlaying ? <FaPause /> : <FaPlay />)
            const playPauseControl = document.createElement('div')
            playPauseControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group'
            playPauseControl.appendChild(playPauseButton)
            map.addControl({
                onAdd: () => playPauseControl,
                onRemove: () => playPauseControl.parentNode.removeChild(playPauseControl)
            }, 'top-right')

            // Projection Button
            const toggleProjection = () => setIs3D(prev => !prev)
            const projectionButton = document.createElement('button')
            projectionButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-projection-toggle'
            projectionButton.type = 'button'
            projectionButton.onclick = toggleProjection
            projectionButton.innerHTML = is3D ? '2D' : '3D'
            const projectionControl = document.createElement('div')
            projectionControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group'
            projectionControl.appendChild(projectionButton)
            map.addControl({
                onAdd: () => projectionControl,
                onRemove: () => projectionControl.parentNode.removeChild(projectionControl)
            }, 'top-left')
        })

        // Globe spinning logic
        const secondsPerRevolution = 120
        const maxSpinZoom = 10
        const slowSpinZoom = 1
        const spinGlobe = () => {
            const map = mapRef.current
            if (!map) return
            const zoom = map.getZoom()
            if (isPlayingRef.current && !userInteracting.current && zoom < maxSpinZoom) {
                let distancePerSecond = 360 / secondsPerRevolution
                if (zoom > slowSpinZoom) {
                    const zoomDif = (maxSpinZoom - zoom) / (maxSpinZoom - slowSpinZoom)
                    distancePerSecond *= zoomDif
                }
                const center = map.getCenter()
                center.lng -= distancePerSecond
                map.easeTo({ center, duration: 1000, easing: n => n })
            }
        }
        intervalId.current = setInterval(spinGlobe, 1000)

        // User interaction handlers
        const handleMouseDown = () => {
            if (!isPlayingRef.current) userInteracting.current = true
        }
        const handleMouseUp = () => {
            if (!isPlayingRef.current) {
                userInteracting.current = false
                spinGlobe()
            }
        }
        map.on('mousedown', handleMouseDown)
        map.on('mouseup', handleMouseUp)
        map.on('dragend', handleMouseUp)
        map.on('pitchend', handleMouseUp)
        map.on('rotateend', handleMouseUp)
        map.on('moveend', spinGlobe)

        return () => {
            clearInterval(intervalId.current)
            map.off('mousedown', handleMouseDown)
            map.off('mouseup', handleMouseUp)
            map.off('dragend', handleMouseUp)
            map.off('pitchend', handleMouseUp)
            map.off('rotateend', handleMouseUp)
            map.off('moveend', spinGlobe)
            map.remove()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mapStyle]) // re-create map if style changes

    // Projection toggle
    useEffect(() => {
        if (mapRef.current) {
            mapRef.current.setProjection(is3D ? 'globe' : 'mercator')
            if (!is3D) mapRef.current.setZoom(1.5)
        }
    }, [is3D])

    // Layer change: safely update raster source/layer for correct WMS update, avoiding race conditions and glitches
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !map.isStyleLoaded()) return;

        // Instead of double-buffering, check if an update is in progress and queue the latest update
        if (map._isLayerUpdating) {
            map._pendingLayerUpdate = { currentLayer, is3D };
            return;
        }
        map._isLayerUpdating = true;

        // Remove old layer/source if they exist
        if (map.getLayer(MAP_LAYER_ID)) map.removeLayer(MAP_LAYER_ID);
        if (map.getSource(MAP_SOURCE_ID)) map.removeSource(MAP_SOURCE_ID);

        // Add new source/layer
        map.addSource(MAP_SOURCE_ID, {
            type: 'raster',
            tiles: [layers[currentLayer].wms],
            tileSize: 256
        });
        map.addLayer({
            id: MAP_LAYER_ID,
            type: 'raster',
            source: MAP_SOURCE_ID,
            paint: { 'raster-opacity': 0.85 }
        });

        // After update, check if a new update was queued during this process
        setTimeout(() => {
            map._isLayerUpdating = false;
            if (map._pendingLayerUpdate) {
                const { currentLayer: nextLayer, is3D: nextIs3D } = map._pendingLayerUpdate;
                map._pendingLayerUpdate = null;
                // Only trigger if the queued update is different
                if (nextLayer !== currentLayer || nextIs3D !== is3D) {
                    setCurrentLayer(nextLayer);
                    setIs3D(nextIs3D);
                }
            }
        }, 0);

        // Cleanup: reset flags if effect is re-run before timeout
        return () => {
            map._isLayerUpdating = false;
            map._pendingLayerUpdate = null;
        };
    }, [currentLayer, is3D]);

    // Navigation handlers
    const handleNextLayer = () => setCurrentLayer(prev => (prev + 1) % layers.length)
    const handlePreviousLayer = () => setCurrentLayer(prev => (prev - 1 + layers.length) % layers.length)

    // Add custom control to Mapbox's control stack
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        // Remove previous custom control if any
        if (map._customLayerStyleControl) {
            map.removeControl(map._customLayerStyleControl);
        }

        // Custom Layer Control
        class LayerStyleControl {
            onAdd(mapInstance) {
                this._map = mapInstance;
                this._container = document.createElement('div');
                this._container.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
                
                // Create button
                this._button = document.createElement('button');
                this._button.className = 'mapboxgl-ctrl-icon layer-style-button';
                this._button.type = 'button';
                this._button.style.padding = '6px';
                this._button.innerHTML = ReactDOMServer.renderToString(<FaLayerGroup size={20} />);
                
                // Create dropdown container
                this._dropdown = document.createElement('div');
                this._dropdown.className = 'map-style-dropdown';
                this._dropdown.style.display = 'none';
                this._dropdown.style.position = 'absolute';
                this._dropdown.style.left = '100%';  // Position to the right
                this._dropdown.style.top = '0';
                this._dropdown.style.marginLeft = '10px';
                this._dropdown.style.backgroundColor = '#fff';
                this._dropdown.style.borderRadius = '4px';
                this._dropdown.style.boxShadow = '0 0 0 2px rgba(0,0,0,0.1)';
                this._dropdown.style.padding = '6px 0';
                this._dropdown.style.zIndex = '401';
                this._dropdown.style.minWidth = '160px';

                // Add dropdown items
                mapStyles.forEach(style => {
                    const item = document.createElement('div');
                    item.style.padding = '6px 12px';
                    item.style.cursor = 'pointer';
                    item.innerHTML = style.label;
                    item.onclick = () => {
                        setMapStyle(style.value);
                        this._hideDropdown();
                    };
                    item.onmouseover = () => item.style.backgroundColor = '#f0f0f0';
                    item.onmouseout = () => item.style.backgroundColor = style.value === mapStyle ? '#f8f8f8' : 'transparent';
                    if (style.value === mapStyle) {
                        item.style.backgroundColor = '#f8f8f8';
                    }
                    this._dropdown.appendChild(item);
                });

                // Toggle dropdown
                this._button.onclick = (e) => {
                    e.stopPropagation();
                    if (this._dropdown.style.display === 'none') {
                        this._showDropdown();
                    } else {
                        this._hideDropdown();
                    }
                };

                // Handle click outside
                document.addEventListener('click', (e) => {
                    if (!this._container.contains(e.target)) {
                        this._hideDropdown();
                    }
                });

                this._container.appendChild(this._button);
                this._container.appendChild(this._dropdown);
                return this._container;
            }

            _showDropdown() {
                this._dropdown.style.display = 'block';
            }

            _hideDropdown() {
                this._dropdown.style.display = 'none';
            }

            onRemove() {
                this._container.parentNode?.removeChild(this._container);
            }
        }

        const customControl = new LayerStyleControl();
        map.addControl(customControl, 'top-left');
        map._customLayerStyleControl = customControl;

        return () => {
            if (map._customLayerStyleControl) {
                map.removeControl(map._customLayerStyleControl);
            }
        };
    }, [mapStyle, setMapStyle]); // Add dependencies

    return (
        <>
            <Container fluid>
                <Row className='px-2'>
                    <Col md={12} className='px-3'>
                        <div style={{ position: 'relative', width: '100%', height: 'calc(100vh - 100px)' }}>
                            {/* Mapbox container */}
                            <div id="global-layers-map" className='mt-3 pt-3 i-border position-relative'
                                style={{
                                    width: '100%',
                                    height: '100%',
                                    borderRadius: '10px'
                                }}>
                                {/* Title at top in fullscreen */}
                                <div style={{
                                    position: 'absolute',
                                    top: 10,
                                    left: 0,
                                    right: 0,
                                    zIndex: 10,
                                    textAlign: 'center',
                                    fontWeight: 'bold',
                                    fontSize: '1.2rem',
                                    color: '#fff',
                                    textShadow: '0 0 5px #000',
                                    pointerEvents: 'none'
                                }}>
                                    {layers[currentLayer].name}
                                </div>
                                {/* Image at bottom in fullscreen */}
                                <div style={{
                                    position: 'absolute',
                                    bottom: 30,
                                    left: 0,
                                    right: 0,
                                    zIndex: 10,
                                    textAlign: 'center',
                                    pointerEvents: 'none'
                                }}>
                                    <img src={layers[currentLayer].image} alt={layers[currentLayer].name}
                                        style={{
                                            maxWidth: '300px',
                                            maxHeight: '100px',
                                            borderRadius: '8px',
                                            background: '#fff'
                                        }} />
                                </div>
                                {/* Navigation buttons at bottom */}
                                <div style={{
                                    position: 'absolute',
                                    bottom: 30,
                                    left: 0,
                                    right: 0,
                                    zIndex: 20,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-evenly',
                                    pointerEvents: 'auto'
                                }}>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={handlePreviousLayer}
                                        aria-label="Previous Layer"
                                    >
                                        <FaArrowLeft />
                                    </Button>
                                    <div style={{ width: '350px', height: '1px' }} />
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={handleNextLayer}
                                        aria-label="Next Layer"
                                    >
                                        <FaArrowRight />
                                    </Button>
                                </div>
                                {/* Controls group (2D/3D + Style) */}
                                <div style={{
                                    position: 'absolute',
                                    top: 10,
                                    left: 10,
                                    // zIndex: 30, // Remove or lower zIndex to avoid blocking Mapbox controls
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'flex-start',
                                    gap: '6px',
                                    pointerEvents: 'none' // Let pointer events pass through except for our button
                                }}>
                                    <div style={{
                                        marginTop: 86
                                    }}>
                                        <div
                                            className="mapboxgl-ctrl mapboxgl-ctrl-group"
                                            style={{
                                                boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                                                pointerEvents: 'auto' // Only our button is clickable
                                            }}
                                        >
                                            <Button
                                                variant="link"
                                                size="sm"
                                                style={{
                                                    padding: 0,
                                                    width: 36,
                                                    height: 36,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: '#333'
                                                }}
                                                onClick={() => setShowStyleDropdown(v => !v)}
                                                aria-label="Map Style"
                                            >
                                                <FaLayerGroup size={20} color='primary' />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Col>
                </Row>
            </Container>
        </>
    )
}

export default GlobalLayers