import React, { useEffect, useState } from 'react';
import { fetchWeatherApi } from 'openmeteo';
import { Spinner, Alert } from 'react-bootstrap';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="custom-tooltip" style={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '5px'
            }}>
                <p style={{ margin: 0 }}><strong>Date:</strong> {new Date(label).toLocaleDateString()}</p>
                <p style={{ margin: 0 }}><strong>Time:</strong> {label}</p>
                {payload.map((pld, index) => (
                    <p key={index} style={{ margin: 0, color: pld.color }}>
                        <strong>{pld.name}:</strong> {pld.value}
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

const WeatherGraph = ({ latitude = 73.0479, longitude = 33.6844 }) => {
    const [weatherData, setWeatherData] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            const params = {
                latitude,
                longitude,
                "hourly": ["pm2_5", "nitrogen_dioxide", "sulphur_dioxide", "ozone", "dust"],
                "current": ["pm2_5", "pm10", "carbon_monoxide", "nitrogen_dioxide", "sulphur_dioxide"]
            };
            const url = "https://air-quality-api.open-meteo.com/v1/air-quality";

            try {
                const responses = await fetchWeatherApi(url, params);

                if (!responses || responses.length === 0) {
                    throw new Error('No data received from the API');
                }

                const response = responses[0];
                const utcOffsetSeconds = response.utcOffsetSeconds();
                const current = response.current();
                const hourly = response.hourly();

                if (!current || !hourly) {
                    throw new Error('Missing current or hourly data');
                }

                const processedData = {
                    current: {
                        time: new Date((Number(current.time()) + utcOffsetSeconds) * 1000),
                        pm25: current.variables(0)?.value() ?? null,
                        pm10: current.variables(1)?.value() ?? null,
                        carbonMonoxide: current.variables(2)?.value() ?? null,
                        nitrogenDioxide: current.variables(3)?.value() ?? null,
                        sulphurDioxide: current.variables(4)?.value() ?? null,
                    },
                    hourly: {
                        time: [...Array((Number(hourly.timeEnd()) - Number(hourly.time())) / hourly.interval())].map(
                            (_, i) => new Date((Number(hourly.time()) + i * hourly.interval() + utcOffsetSeconds) * 1000)
                        ),
                        pm25: hourly.variables(0)?.valuesArray() ?? [],
                        nitrogenDioxide: hourly.variables(1)?.valuesArray() ?? [],
                        sulphurDioxide: hourly.variables(2)?.valuesArray() ?? [],
                        ozone: hourly.variables(3)?.valuesArray() ?? [],
                        dust: hourly.variables(4)?.valuesArray() ?? [],
                    },
                };

                setWeatherData(processedData);
                setError(null);

            } catch (err) {
                setError(err.message);
                console.error('Error fetching weather data:', err);
            }
        };

        fetchData();
    }, [latitude, longitude]);

    const formatValue = (value) => {
        return value === null || isNaN(value) ? '0' : value.toFixed(2);
    };

    const formatChartData = (weatherData) => {
        if (!weatherData) return [];
        return weatherData.hourly.time.map((time, index) => ({
            time: new Date(time).toLocaleTimeString(),
            pm25: formatValue(weatherData.hourly.pm25[index]),
            nitrogenDioxide: formatValue(weatherData.hourly.nitrogenDioxide[index]),
            sulphurDioxide: formatValue(weatherData.hourly.sulphurDioxide[index]),
            ozone: formatValue(weatherData.hourly.ozone[index]),
            dust: formatValue(weatherData.hourly.dust[index]),
        }));
    };

    if (error) {
        return <Alert variant="danger">Error: {error}</Alert>;
    }

    if (!weatherData) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ height: '300px' }}>
                <Spinner animation="border" role="status">
                    <span className="visually-hidden">Loading...</span>
                </Spinner>
            </div>
        );
    }

    const chartData = formatChartData(weatherData);

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                        dataKey="time"
                        tick={{ fontSize: 12 }}
                        angle={-45}
                        textAnchor="end"
                        height={50}
                    />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={(value) => value.toString()} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="pm25" stroke="#8884d8" name="PM2.5" dot={false} />
                    <Line type="monotone" dataKey="nitrogenDioxide" stroke="#82ca9d" name="NO₂" dot={false} />
                    <Line type="monotone" dataKey="sulphurDioxide" stroke="#ff7300" name="SO₂" dot={false} />
                    <Line type="monotone" dataKey="ozone" stroke="#ff0000" name="O₃" dot={false} />
                    <Line type="monotone" dataKey="dust" stroke="#ffc658" name="Dust" dot={false} />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
};

export default WeatherGraph;