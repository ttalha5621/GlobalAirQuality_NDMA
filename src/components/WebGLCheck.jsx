import mapboxgl from 'mapbox-gl';

const WebGLCheck = () => {
    if (!mapboxgl.supported()) {
        return (
            <div className="alert alert-danger">
                Your browser does not support Mapbox GL
            </div>
        );
    }
    return null;
};

export default WebGLCheck;
