import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { purchasesAPI, documentsAPI, videosAPI } from '../services/api';

export default function DownloadsScreen() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPurchases();
  }, []);

  const loadPurchases = async () => {
    try {
      const response = await purchasesAPI.getMyPurchases();
      // Filter only active purchases
      const activePurchases = (response.data.data || []).filter(p => p.status === 'active');
      setPurchases(activePurchases);
    } catch (error) {
      console.error('Load purchases error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPurchases();
  };

  const handleAccess = async (item) => {
    try {
      let url;
      if (item.content_type === 'document') {
        const response = await documentsAPI.getDownloadUrl(item.content_id);
        url = response.data.url;
      } else if (item.content_type === 'video') {
        const response = await videosAPI.getStreamUrl(item.content_id);
        url = response.data.url;
      }
      
      if (url) {
        Linking.openURL(url);
      }
    } catch (error) {
      console.error('Access error:', error);
      Alert.alert('Error', 'Failed to access content');
    }
  };

  const renderDownload = ({ item }) => {
    const itemData = item.document || item.video;
    const title = itemData?.title || 'Content';
    const isDocument = item.content_type === 'document';
    
    return (
      <View style={styles.downloadCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.title}>
            {isDocument ? '📄' : '🎥'} {title}
          </Text>
        </View>
        <Text style={styles.courseText}>
          Course: {itemData?.course?.name || 'N/A'}
        </Text>
        <Text style={styles.date}>
          Purchased: {new Date(item.purchased_at).toLocaleDateString()}
        </Text>
        {itemData?.file_size && (
          <Text style={styles.sizeText}>
            Size: {(itemData.file_size / 1024 / 1024).toFixed(2)} MB
          </Text>
        )}
        {itemData?.duration && (
          <Text style={styles.sizeText}>
            Duration: {Math.floor(itemData.duration / 60)}:{String(itemData.duration % 60).padStart(2, '0')}
          </Text>
        )}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.button}
            onPress={() => handleAccess(item)}
          >
            <Text style={styles.buttonText}>
              {isDocument ? '📥 Download' : '▶️ Watch'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {purchases.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>📥</Text>
          <Text style={styles.emptyTitle}>No Purchases Yet</Text>
          <Text style={styles.emptySubtitle}>
            Purchase documents and videos to access them here
          </Text>
        </View>
      ) : (
        <FlatList
          data={purchases}
          renderItem={renderDownload}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    padding: 16,
  },
  downloadCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardHeader: {
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  courseText: {
    fontSize: 14,
    color: '#667eea',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  sizeText: {
    fontSize: 13,
    color: '#9ca3af',
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    backgroundColor: '#667eea',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonSecondary: {
    backgroundColor: '#f3f4f6',
  },
  buttonTextSecondary: {
    color: '#667eea',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
});
