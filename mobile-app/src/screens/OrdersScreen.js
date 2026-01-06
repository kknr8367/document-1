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

export default function OrdersScreen() {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPurchases();
  }, []);

  const loadPurchases = async () => {
    try {
      const response = await purchasesAPI.getMyPurchases();
      setPurchases(response.data.data || []);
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

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return '#10b981';
      case 'pending':
        return '#f59e0b';
      case 'expired':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const handleDownload = async (item) => {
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
      console.error('Download error:', error);
      Alert.alert('Error', 'Failed to access content');
    }
  };

  const renderPurchase = ({ item }) => {
    const itemData = item.document || item.video;
    const title = itemData?.title || 'Content';
    const isDocument = item.content_type === 'document';
    
    return (
      <View style={styles.orderCard}>
        <View style={styles.orderHeader}>
          <Text style={styles.orderTitle}>
            {isDocument ? '📄' : '🎥'} {title}
          </Text>
          <Text
            style={[styles.status, { color: getStatusColor(item.status) }]}
          >
            {item.status.toUpperCase()}
          </Text>
        </View>
        <View style={styles.orderDetails}>
          <Text style={styles.orderLabel}>Price:</Text>
          <Text style={styles.orderValue}>Rs.{item.price}</Text>
        </View>
        <View style={styles.orderDetails}>
          <Text style={styles.orderLabel}>Purchased:</Text>
          <Text style={styles.orderValue}>
            {new Date(item.purchased_at).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.orderDetails}>
          <Text style={styles.orderLabel}>Course:</Text>
          <Text style={styles.orderValue}>{itemData?.course?.name || 'N/A'}</Text>
        </View>
        {item.status === 'active' && (
          <TouchableOpacity
            style={styles.downloadButton}
            onPress={() => handleDownload(item)}
          >
            <Text style={styles.downloadButtonText}>
              {isDocument ? '📥 Download' : '▶️ Watch'}
            </Text>
          </TouchableOpacity>
        )}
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
          <Text style={styles.emptyText}>📦</Text>
          <Text style={styles.emptyTitle}>No Purchases Yet</Text>
          <Text style={styles.emptySubtitle}>
            Your purchased content will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={purchases}
          renderItem={renderPurchase}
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
  orderCard: {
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
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  orderTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  status: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  orderLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  orderValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  downloadButton: {
    backgroundColor: '#667eea',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  downloadButtonText: {
    color: '#fff',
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
