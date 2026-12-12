import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, Compass, Layers, MapPin, Navigation, Phone, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import {
  DEHRADUN_CENTER,
  DEHRADUN_WARDS,
  subscribeCollectorLocation,
} from '../services/etrashService';

function calcDistanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function TrackView() {
  const { user } = useAuth();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const collectorMarkerRef = useRef(null);
  const houseMarkerRef = useRef(null);
  const routeLineRef = useRef(null);
  const allWardsLayerRef = useRef(null);

  const [collector, setCollector] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [showAllWards, setShowAllWards] = useState(false);

  const wardMeta = DEHRADUN_WARDS[String(user.wardNo)] || DEHRADUN_WARDS['1'];

  // Approximate house coordinates inside the user's Dehradun ward
  const houseCoords = useMemo(() => {
    const houseOffset = ((Number(user.houseNo) % 30) - 15) * 0.00025;
    return [
      Number((wardMeta.Latitude + 0.0032 + houseOffset).toFixed(5)),
      Number((wardMeta.Longitude - 0.0028 + houseOffset).toFixed(5)),
    ];
  }, [wardMeta, user.houseNo]);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeCollectorLocation({ wardNo: user.wardNo }, (data) => {
      setCollector(data);
      setLoading(false);
    });
    return unsub;
  }, [user.wardNo]);

  useEffect(() => {
    if (!simulating) return;
    const interval = setInterval(() => {
      setCollector((prev) => {
        if (!prev) return prev;
        const stepLat = (houseCoords[0] - prev.latitude) * 0.14 + (Math.random() - 0.5) * 0.0003;
        const stepLon = (houseCoords[1] - prev.longitude) * 0.14 + (Math.random() - 0.5) * 0.0003;
        return {
          ...prev,
          latitude: Number((prev.latitude + stepLat).toFixed(5)),
          longitude: Number((prev.longitude + stepLon).toFixed(5)),
        };
      });
    }, 1800);
    return () => clearInterval(interval);
  }, [simulating, houseCoords]);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    const coords =
      collector?.latitude && collector?.longitude
        ? [collector.latitude, collector.longitude]
        : DEHRADUN_CENTER;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView(coords, 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors · Dehradun',
      }).addTo(map);

      const collectorIcon = L.divIcon({
        className: '',
        html: `<div style="width:22px;height:22px;border-radius:50%;background:#059669;border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.35);"></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });

      const houseIcon = L.divIcon({
        className: '',
        html: `<div style="width:20px;height:20px;border-radius:6px;background:#0284c7;border:2.5px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      collectorMarkerRef.current = L.marker(coords, { icon: collectorIcon })
        .addTo(map)
        .bindPopup(
          `<b>${collector?.name || 'Collector'}</b><br/>Ward ${user.wardNo} · ${wardMeta.area}`
        );

      houseMarkerRef.current = L.marker(houseCoords, { icon: houseIcon })
        .addTo(map)
        .bindPopup(`<b>House ${user.houseNo}</b><br/>Ward ${user.wardNo}, Dehradun`);

      routeLineRef.current = L.polyline([coords, houseCoords], {
        color: '#059669',
        weight: 3,
        dashArray: '6 6',
        opacity: 0.75,
      }).addTo(map);

      allWardsLayerRef.current = L.layerGroup();
      mapInstanceRef.current = map;
    } else {
      collectorMarkerRef.current?.setLatLng(coords);
      houseMarkerRef.current?.setLatLng(houseCoords);
      routeLineRef.current?.setLatLngs([coords, houseCoords]);
      if (!showAllWards) {
        mapInstanceRef.current.panTo(coords);
      }
    }
  }, [collector, houseCoords, user.wardNo, user.houseNo, wardMeta.area, showAllWards]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = allWardsLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (showAllWards) {
      Object.entries(DEHRADUN_WARDS).forEach(([w, info]) => {
        L.circleMarker([info.Latitude, info.Longitude], {
          radius: w === String(user.wardNo) ? 9 : 7,
          fillColor: w === String(user.wardNo) ? '#059669' : '#e11d48',
          color: '#fff',
          weight: 2,
          fillOpacity: 0.9,
        })
          .bindPopup(`<b>Ward ${w}</b><br/>${info.area}<br/>Collector: ${info.Name}`)
          .addTo(layer);
      });
      layer.addTo(map);
      map.setView(DEHRADUN_CENTER, 12);
    } else {
      map.removeLayer(layer);
      if (collector?.latitude && collector?.longitude) {
        map.setView([collector.latitude, collector.longitude], 14);
      }
    }
  }, [showAllWards, user.wardNo, collector]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const centerOnDehradun = () => {
    setShowAllWards(true);
    mapInstanceRef.current?.setView(DEHRADUN_CENTER, 12);
  };

  const distanceMeters =
    collector?.latitude && collector?.longitude
      ? calcDistanceMeters(collector.latitude, collector.longitude, houseCoords[0], houseCoords[1])
      : null;

  if (!loading && !collector) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
        <AlertTriangle size={40} color="var(--accent)" style={{ marginBottom: '0.75rem' }} />
        <h2 style={{ margin: '0 0 0.5rem' }}>Tracking Unavailable</h2>
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          The tracking information for Ward {user.wardNo} (Dehradun) is not updated yet.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1rem',
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>Dehradun Collector Tracking</h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Ward {user.wardNo} · {collector?.area || wardMeta.area}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${showAllWards ? 'btn-soft' : 'btn-outline'}`}
            onClick={() => setShowAllWards((v) => !v)}
          >
            <Layers size={15} />
            {showAllWards ? 'Focus My Ward' : 'All Dehradun Wards'}
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={centerOnDehradun}>
            <Compass size={15} />
            Dehradun City
          </button>
          {/* Simulate movement button removed — demo mode is gone */}
        </div>
      </div>

      <div ref={mapContainerRef} className="map-container" />

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          marginTop: '0.65rem',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#059669' }} />
          Collector Vehicle
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: 3, background: '#0284c7' }} />
          House {user.houseNo}
        </span>
        {distanceMeters !== null && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--primary-dark)', fontWeight: 600 }}>
            <MapPin size={13} />
            {distanceMeters < 1000
              ? `${distanceMeters} m away`
              : `${(distanceMeters / 1000).toFixed(2)} km away`}
          </span>
        )}
      </div>

      <div className="duty-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Avatar src={collector?.avatarUrl} name={collector?.name || 'Collector'} size={68} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.25rem' }}>
              <span className="pill pill-green">
                <Radio size={12} />
                ON DUTY · WARD {user.wardNo}
              </span>
              {collector?.id && <span className="pill pill-slate">ID: {collector.id}</span>}
            </div>
            <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{collector?.name || '---'}</div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
              {collector?.area || wardMeta.area} · GPS: {collector?.latitude ?? '--'}, {collector?.longitude ?? '--'}
            </div>
          </div>
        </div>

        {collector?.mobile && collector.mobile !== '---' && (
          <a href={`tel:${collector.mobile}`} className="btn btn-soft">
            <Phone size={16} />
            Call {collector.mobile}
          </a>
        )}
      </div>
    </div>
  );
}
