import React, { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { FaPause, FaPlay } from 'react-icons/fa';
import ReactDOMServer from 'react-dom/server';
import { Col, Container, Row } from 'react-bootstrap';
import PopulationDensityImg from '../assets/LayerImages/pop.png';

mapboxgl.accessToken = 'pk.eyJ1IjoibmVvYzIwMjMiLCJhIjoiY2x1aTBubHAwMjYzOTJqcGc2cGFhMHU2ciJ9.tFU9_qFCY02qCvfiPMPDUg';

const PopulationDensity = () => {
    const mapRef = useRef(null);
    const intervalId = useRef(null);
    const userInteracting = useRef(false);
    const [isPlaying, setIsPlaying] = useState(true);
    const [is3D, setIs3D] = useState(true);
    const isPlayingRef = useRef(isPlaying); // <-- Move useRef here

    // Keep isPlayingRef in sync with isPlaying
    useEffect(() => {
        isPlayingRef.current = isPlaying;
    }, [isPlaying]);

    // Create the map only once
    useEffect(() => {
        const map = new mapboxgl.Map({
            container: 'population-density-map',
            style: 'mapbox://styles/mapbox/standard-satellite',
            zoom: 1.5,
            center: [73.0479, 33.6844], // Islamabad, Pakistan
            projection: is3D ? 'globe' : 'mercator'
        });

        mapRef.current = map;

        // Add Mapbox controls
        map.addControl(new mapboxgl.NavigationControl(), 'top-right');
        map.addControl(new mapboxgl.FullscreenControl(), 'top-left');

        let playPauseButton = null;

        map.on('load', () => {
            map.addSource('seasurfacecurrent', {
                'type': 'raster',
                'tiles': [
                    'https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&LAYERS=GPW_Population_Density_2020&VERSION=1.3.0&FORMAT=image/png&TRANSPARENT=true&WIDTH=256&HEIGHT=256&CRS=EPSG:3857&BBOX={bbox-epsg-3857}'
                ],
                'tileSize': 128
            });

            map.addLayer({
                'id': 'seasurfacecurrent',
                'type': 'raster',
                'source': 'seasurfacecurrent',
                'paint': { 'raster-opacity': 0.85 },
            });
            map.setLayoutProperty('seasurfacecurrent', 'visibility', 'visible');

            // Use functional update to always get latest state
            const togglePlayPause = () => {
                setIsPlaying(prev => {
                    const next = !prev;
                    // Update icon immediately
                    if (playPauseButton) {
                        playPauseButton.innerHTML = ReactDOMServer.renderToString(next ? <FaPause /> : <FaPlay />);
                    }
                    if (!next) {
                        userInteracting.current = false;
                    }
                    return next;
                });
            };

            // Add play/pause button to the map
            playPauseButton = document.createElement('button');
            playPauseButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-play-pause';
            playPauseButton.type = 'button';
            playPauseButton.onclick = togglePlayPause;
            playPauseButton.innerHTML = ReactDOMServer.renderToString(isPlaying ? <FaPause /> : <FaPlay />);

            const playPauseControl = document.createElement('div');
            playPauseControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
            playPauseControl.appendChild(playPauseButton);

            map.addControl({
                onAdd: () => playPauseControl,
                onRemove: () => playPauseControl.parentNode.removeChild(playPauseControl)
            }, 'top-right');

            const toggleProjection = () => {
                setIs3D(!is3D);
                if (is3D) {
                    map.setProjection('mercator');
                    map.setZoom(1.5); // Set zoom to 1 when switching to 2D
                } else {
                    map.setProjection('globe');
                }
            };

            const projectionButton = document.createElement('button');
            projectionButton.className = 'mapboxgl-ctrl-icon mapboxgl-ctrl-projection-toggle';
            projectionButton.type = 'button';
            projectionButton.onclick = toggleProjection;
            projectionButton.innerHTML = is3D ? '2D' : '3D';

            const projectionControl = document.createElement('div');
            projectionControl.className = 'mapboxgl-ctrl mapboxgl-ctrl-group';
            projectionControl.appendChild(projectionButton);

            map.addControl({
                onAdd: () => projectionControl,
                onRemove: () => projectionControl.parentNode.removeChild(projectionControl)
            }, 'top-left');
        });

        // --- Move spinGlobe and interval setup outside useEffect, and use refs for state ---
        const secondsPerRevolution = 120;
        const maxSpinZoom = 10;
        const slowSpinZoom = 1;

        const spinGlobe = () => {
            const map = mapRef.current;
            if (!map) return;
            const zoom = map.getZoom();
            if (isPlayingRef.current && !userInteracting.current && zoom < maxSpinZoom) {
                let distancePerSecond = 360 / secondsPerRevolution;
                if (zoom > slowSpinZoom) {
                    const zoomDif = (maxSpinZoom - zoom) / (maxSpinZoom - slowSpinZoom);
                    distancePerSecond *= zoomDif;
                }
                const center = map.getCenter();
                center.lng -= distancePerSecond;
                map.easeTo({ center, duration: 1000, easing: (n) => n });
            }
        };

        intervalId.current = setInterval(spinGlobe, 1000);

        const handleMouseDown = () => {
            if (!isPlayingRef.current) {
                userInteracting.current = true;
            }
        };
        const handleMouseUp = () => {
            if (!isPlayingRef.current) {
                userInteracting.current = false;
                spinGlobe();
            }
        };

        map.on('mousedown', handleMouseDown);
        map.on('mouseup', handleMouseUp);
        map.on('dragend', handleMouseUp);
        map.on('pitchend', handleMouseUp);
        map.on('rotateend', handleMouseUp);
        map.on('moveend', spinGlobe);

        return () => {
            clearInterval(intervalId.current);
            map.off('mousedown', handleMouseDown);
            map.off('mouseup', handleMouseUp);
            map.off('dragend', handleMouseUp);
            map.off('pitchend', handleMouseUp);
            map.off('rotateend', handleMouseUp);
            map.off('moveend', spinGlobe);
            map.remove();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []); // Only run once

    // Handle projection toggle
    useEffect(() => {
        if (mapRef.current) {
            mapRef.current.setProjection(is3D ? 'globe' : 'mercator');
            if (!is3D) {
                mapRef.current.setZoom(1.5); // Optional: set zoom when switching to 2D
            }
        }
    }, [is3D]);

    // Handle play/pause (spinning)
    useEffect(() => {
        // No need to recreate the map or reset center
        // Just let the spinGlobe logic use the latest isPlaying value
    }, [isPlaying]);

    return (
        <>
            <Container fluid>
                <Row className='px-2'>
                    <Col md={12} className='px-3'>
                        <div id="population-density-map" className='mt-3 pt-3 i-border position-relative' style={{
                            width: '100%',
                            height: 'calc(100vh - 100px)',
                            borderRadius: '10px'
                        }}>
                            {/* Heading at top */}
                            <div style={{
                                position: 'absolute',
                                top: 10,
                                left: 0,
                                right: 0,
                                zIndex: 2,
                                textAlign: 'center',
                                fontWeight: 'bold',
                                fontSize: '1.2rem',
                                color: '#fff',
                                textShadow: '0 0 5px #000'
                            }}>
                                Population Density (2020)
                            </div>
                            {/* Image at bottom */}
                            <div style={{
                                position: 'absolute',
                                bottom: 10,
                                left: 0,
                                right: 0,
                                zIndex: 2,
                                textAlign: 'center'
                            }}>
                                <img
                                    src={PopulationDensityImg}
                                    alt="Population Density"
                                    style={{
                                        maxWidth: '300px',
                                        maxHeight: '100px',
                                        borderRadius: '8px',
                                        background: '#fff'
                                    }}
                                />
                            </div>
                        </div>
                    </Col>
                </Row>
            </Container >
        </>
    )
}

export default PopulationDensity