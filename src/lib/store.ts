
"use client";

import { useState, useEffect, useCallback } from 'react';

export interface Media {
  id: string;
  albumId: string;
  name: string;
  url: string;
  type: 'image' | 'video';
  createdAt: number;
}

export interface Album {
  id: string;
  artistId: string;
  name: string;
  coverUrl?: string;
  createdAt: number;
}

export interface Artist {
  id: string;
  name: string;
  coverUrl?: string;
  createdAt: number;
}

interface VaultData {
  artists: Artist[];
  albums: Album[];
  media: Media[];
  totalBytes: number;
}

const STORAGE_KEY = 'mwr_vault_data_v1';
const MAX_STORAGE_BYTES = 10 * 1024 * 1024 * 1024; // 10 GB

export function useVaultStore() {
  const [data, setData] = useState<VaultData>({
    artists: [],
    albums: [],
    media: [],
    totalBytes: 3400000000, // Starting at 3.4GB as per example
  });

  const loadData = useCallback(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setData(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse vault data", e);
      }
    }
  }, []);

  useEffect(() => {
    loadData();
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, [loadData]);

  const saveData = (newData: VaultData) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    setData(newData);
    // Dispatch custom event for same-tab sync if needed, though state handles it
    window.dispatchEvent(new Event('storage'));
  };

  const addArtist = (name: string) => {
    const newArtist: Artist = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      createdAt: Date.now(),
    };
    saveData({ ...data, artists: [...data.artists, newArtist] });
  };

  const updateArtist = (id: string, name: string) => {
    saveData({
      ...data,
      artists: data.artists.map(a => a.id === id ? { ...a, name } : a)
    });
  };

  const deleteArtist = (id: string) => {
    saveData({
      ...data,
      artists: data.artists.filter(a => a.id !== id),
      albums: data.albums.filter(alb => alb.artistId !== id),
      media: data.media.filter(m => !data.albums.find(alb => alb.id === m.albumId && alb.artistId === id))
    });
  };

  const addAlbum = (artistId: string, name: string) => {
    const newAlbum: Album = {
      id: Math.random().toString(36).substr(2, 9),
      artistId,
      name,
      createdAt: Date.now(),
    };
    saveData({ ...data, albums: [...data.albums, newAlbum] });
    return newAlbum;
  };

  const deleteAlbum = (id: string) => {
    saveData({
      ...data,
      albums: data.albums.filter(a => a.id !== id),
      media: data.media.filter(m => m.albumId !== id)
    });
  };

  const addMedia = (albumId: string, fileData: Partial<Media>) => {
    const newMedia: Media = {
      id: Math.random().toString(36).substr(2, 9),
      albumId,
      name: fileData.name || 'Untitled',
      url: fileData.url || '',
      type: fileData.type || 'image',
      createdAt: Date.now(),
    };
    // Simulate size increase (random 1-5MB)
    const size = Math.floor(Math.random() * 4000000) + 1000000;
    saveData({ 
      ...data, 
      media: [...data.media, newMedia],
      totalBytes: data.totalBytes + size
    });
  };

  const deleteMedia = (id: string) => {
    const size = Math.floor(Math.random() * 4000000) + 1000000;
    saveData({
      ...data,
      media: data.media.filter(m => m.id !== id),
      totalBytes: Math.max(0, data.totalBytes - size)
    });
  };

  const setAlbumThumbnail = (albumId: string, url: string) => {
    saveData({
      ...data,
      albums: data.albums.map(a => a.id === albumId ? { ...a, coverUrl: url } : a)
    });
    // Also update artist cover if needed
    const album = data.albums.find(a => a.id === albumId);
    if (album) {
      saveData({
        ...data,
        albums: data.albums.map(a => a.id === albumId ? { ...a, coverUrl: url } : a),
        artists: data.artists.map(art => art.id === album.artistId ? { ...art, coverUrl: url } : art)
      });
    }
  };

  return {
    ...data,
    maxBytes: MAX_STORAGE_BYTES,
    addArtist,
    updateArtist,
    deleteArtist,
    addAlbum,
    deleteAlbum,
    addMedia,
    deleteMedia,
    setAlbumThumbnail
  };
}
