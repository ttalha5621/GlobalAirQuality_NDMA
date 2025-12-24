import { Col, Container, Row } from 'react-bootstrap';
import PopulationDensity from './PopulationDensity';
import GlobalLayers from './GlobalLayers';
import WeatherGraph from './Graphs';
import WebGLCheck from '../components/WebGLCheck';
import video2 from '../assets/video2.mp4';


const Home = () => {
    return (
        <>
            <WebGLCheck />
            <Container fluid>
                <Row className='px-2'>
                    <Col md={4} className='px-3'>
                        <GlobalLayers />
                    </Col>
                    <Col md={4} className='px-3'>
                        <PopulationDensity />
                    </Col>
                    <Col md={4} className='px-3'>
                        <Row>
                            <Col md={12} className='px-3'>
                                <div className='i-border mt-3' style={{
                                    width: '100%',
                                    height: '43vh',
                                    borderRadius: '10px'
                                }}>
                                    <video
                                        style={{ width: '100%', height: '100%', objectFit: 'fill', borderRadius: '10px' }}
                                        autoPlay
                                        muted
                                        loop
                                        controls
                                    >
                                        <source src={video2} type="video/mp4" />
                                        Your browser does not support the video tag.
                                    </video>
                                </div>
                            </Col>
                            <Col md={12} className='px-3'>
                                <div className='i-border mt-3 p-2' style={{
                                    width: '100%',
                                    height: '43vh',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    backgroundColor: '#f3f3f3'
                                }}>
                                    <WeatherGraph />
                                </div>
                            </Col>
                        </Row>
                    </Col>
                </Row>
            </Container>
        </>
    )
}

export default Home