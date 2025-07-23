import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  Alert,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Dimensions,
  Animated,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config/api';

interface Transaction {
  id: number;
  type: string;
  description: string;
  amount: number;
  status: string;
  timestamp: string;
}

interface DateRange {
  startDate: Date;
  endDate: Date;
}

// Skeleton Loading Component for Transactions Screen
const SkeletonLoader = () => {
  const [shimmerAnim] = useState(new Animated.Value(0.3));

  useEffect(() => {
    const shimmer = () => {
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 0.8,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start(() => shimmer());
    };
    shimmer();
  }, [shimmerAnim]);

  const SkeletonBox = ({ width, height, style }: { width: number | string; height: number; style?: any }) => (
    <Animated.View
      style={[
        {
          width,
          height,
          backgroundColor: '#e5e7eb',
          borderRadius: 8,
          opacity: shimmerAnim,
        },
        style,
      ]}
    />
  );

  return (
    <SafeAreaView style={skeletonStyles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Header Skeleton */}
      <View style={skeletonStyles.header}>
        <SkeletonBox width={24} height={24} style={{ borderRadius: 12 }} />
        <SkeletonBox width={120} height={24} />
        <View style={{ width: 24 }} />
      </View>

      {/* Filter Buttons Skeleton */}
      <View style={skeletonStyles.filterContainer}>
        <View style={skeletonStyles.filterScrollView}>
          {[1, 2, 3, 4, 5].map((index) => (
            <SkeletonBox 
              key={index}
              width={index === 1 ? 60 : index === 2 ? 80 : index === 3 ? 90 : index === 4 ? 100 : 70} 
              height={36} 
              style={{ borderRadius: 18, marginRight: 8 }} 
            />
          ))}
        </View>
      </View>

      {/* Transaction Cards Skeleton */}
      <View style={skeletonStyles.listContainer}>
        {[1, 2, 3, 4, 5, 6].map((index) => (
          <View key={index} style={skeletonStyles.transactionCard}>
            <View style={skeletonStyles.transactionHeader}>
              {/* Transaction Icon Skeleton */}
              <SkeletonBox width={48} height={48} style={{ borderRadius: 24 }} />
              
              {/* Transaction Info Skeleton */}
              <View style={skeletonStyles.transactionInfo}>
                <SkeletonBox width="80%" height={16} style={{ marginBottom: 6 }} />
                <SkeletonBox width="60%" height={14} />
              </View>
              
              {/* Transaction Amount Skeleton */}
              <View style={skeletonStyles.transactionAmount}>
                <SkeletonBox width={80} height={18} style={{ marginBottom: 4 }} />
                <SkeletonBox width={60} height={14} />
              </View>
            </View>
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
};

const TransactionsScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState<DateRange | null>(null);
  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [selectedStartDate, setSelectedStartDate] = useState<Date>(new Date());
  const [selectedEndDate, setSelectedEndDate] = useState<Date>(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState<boolean>(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState<boolean>(false);
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [isSelectingStartDate, setIsSelectingStartDate] = useState<boolean>(true);

  useEffect(() => {
    if (user) {
      loadTransactions(true);
    }
  }, [user, selectedFilter, customDateRange]);

  const loadTransactions = async (reset = false) => {
    if (!user) return;

    try {
      if (reset) {
        setLoading(true);
        setPage(1);
      }

      // Get Firebase token
      const token = await user.getIdToken();

      const currentPage = reset ? 1 : page;
      let url = `${API_BASE_URL}/api/transactions?page=${currentPage}&limit=5`;
      
      if (selectedFilter !== 'all') {
        const now = new Date();
        let startDate: Date | null = null;
        let endDate: Date | null = null;

        switch (selectedFilter) {
          case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
            break;
          case 'yesterday':
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            startDate = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
            endDate = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 59, 59);
            break;
          case 'thisWeek':
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - now.getDay());
            startDate = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate());
            endDate = now;
            break;
          case 'thisMonth':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = now;
            break;
          case 'custom':
            if (customDateRange) {
              startDate = customDateRange.startDate;
              endDate = customDateRange.endDate;
            }
            break;
        }

        if (startDate && endDate) {
          url += `&startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`;
        }
      }

      console.log('Loading transactions from:', url);
      console.log('Using token:', token ? 'Token available' : 'No token');
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        throw new Error(`Failed to load transactions: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('Received data:', data);
      
      if (reset) {
        setTransactions(data.transactions || []);
      } else {
        setTransactions(prev => [...prev, ...(data.transactions || [])]);
      }
      
      setHasMore(data.transactions && data.transactions.length === 10);
      setPage(prev => reset ? 2 : prev + 1);
    } catch (error) {
      console.error('Error loading transactions:', error);
      Alert.alert('Error', 'Failed to load transactions');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadTransactions(true);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      setLoadingMore(true);
      loadTransactions(false);
    }
  };

  const handleCustomDateSelection = () => {
    const today = new Date();
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(today.getDate() - 30);
    
    // Initialize with default values
    setSelectedStartDate(thirtyDaysAgo);
    setSelectedEndDate(today);
    
    setShowDatePickerModal(true);
  };

  const applyCustomDateRange = () => {
    if (selectedStartDate && selectedEndDate) {
      if (selectedStartDate <= selectedEndDate) {
        setCustomDateRange({
          startDate: selectedStartDate,
          endDate: selectedEndDate,
        });
        setSelectedFilter('custom');
        setShowDatePickerModal(false);
      } else {
        Alert.alert('Error', 'Start date must be before end date');
      }
    } else {
      Alert.alert('Error', 'Please select both start and end dates');
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return 'Invalid Date';
      }
      
      const now = new Date();
      const diffInMs = now.getTime() - date.getTime();
      const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));
      
      // Show relative time for recent transactions
      if (diffInDays === 0) {
        return date.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }) + ' Today';
      } else if (diffInDays === 1) {
        return date.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        }) + ' Yesterday';
      } else if (diffInDays < 7) {
        return date.toLocaleDateString('en-IN', {
          weekday: 'short',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        });
      } else {
        return date.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: diffInDays > 365 ? 'numeric' : undefined,
          hour: '2-digit',
          minute: '2-digit',
          hour12: true
        });
      }
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid Date';
    }
  };

  // Calendar helper functions
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const generateCalendarDays = (date: Date) => {
    const daysInMonth = getDaysInMonth(date);
    const firstDayOfMonth = getFirstDayOfMonth(date);
    const days = [];

    // Add empty slots for days before month starts
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(date.getFullYear(), date.getMonth(), day));
    }

    return days;
  };

  const isSameDay = (date1: Date, date2: Date) => {
    return date1.getDate() === date2.getDate() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getFullYear() === date2.getFullYear();
  };

  const renderCalendar = () => {
    const days = generateCalendarDays(calendarDate);
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const changeMonth = (direction: number) => {
      const newDate = new Date(calendarDate);
      newDate.setMonth(newDate.getMonth() + direction);
      setCalendarDate(newDate);
    };

    const selectDate = (date: Date | null) => {
      if (!date) return;

      if (isSelectingStartDate) {
        setSelectedStartDate(date);
        setIsSelectingStartDate(false);
      } else {
        setSelectedEndDate(date);
        setIsSelectingStartDate(true);
      }
    };

    return (
      <View style={styles.calendarContainer}>
        {/* Calendar Header */}
        <View style={styles.calendarHeader}>
          <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.calendarNavButton}>
            <Text style={styles.calendarNavText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.calendarTitle}>
            {monthNames[calendarDate.getMonth()]} {calendarDate.getFullYear()}
          </Text>
          <TouchableOpacity onPress={() => changeMonth(1)} style={styles.calendarNavButton}>
            <Text style={styles.calendarNavText}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Calendar Day Headers */}
        <View style={styles.calendarDayHeaders}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <Text key={day} style={styles.calendarDayHeader}>{day}</Text>
          ))}
        </View>

        {/* Calendar Days Grid */}
        <View style={styles.calendarGrid}>
          {days.map((day, index) => {
            if (!day) {
              return <View key={index} style={styles.calendarEmptyDay} />;
            }

            const isStartDate = isSameDay(day, selectedStartDate);
            const isEndDate = isSameDay(day, selectedEndDate);
            const isInRange = selectedStartDate && selectedEndDate && 
                              day >= selectedStartDate && day <= selectedEndDate;
            const isToday = isSameDay(day, new Date());

            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.calendarDay,
                  isStartDate && styles.calendarSelectedStartDay,
                  isEndDate && styles.calendarSelectedEndDay,
                  isInRange && styles.calendarRangeDay,
                  isToday && styles.calendarToday,
                ]}
                onPress={() => selectDate(day)}
              >
                <Text style={[
                  styles.calendarDayText,
                  (isStartDate || isEndDate) && styles.calendarSelectedDayText,
                  isToday && styles.calendarTodayText,
                ]}>
                  {day.getDate()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Date Selection Status */}
        <View style={styles.dateSelectionStatus}>
          <Text style={styles.dateStatusText}>
            {isSelectingStartDate ? 'Select start date' : 'Select end date'}
          </Text>
          <View style={styles.selectedDatesDisplay}>
            <Text style={styles.selectedDateText}>
              Start: {selectedStartDate.toLocaleDateString('en-IN')}
            </Text>
            <Text style={styles.selectedDateText}>
              End: {selectedEndDate.toLocaleDateString('en-IN')}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'coin_purchase':
        return 'currency-inr';
      case 'deduction':
        return 'minus-circle';
      case 'earning':
        return 'plus-circle';
      case 'direct_connection_earning':
        return 'currency-inr';
      default:
        return 'cash';
    }
  };

  const getTransactionColor = (type: string) => {
    switch (type) {
      case 'coin_purchase':
      case 'earning':
      case 'direct_connection_earning':
        return '#22c55e';
      case 'deduction':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const formatAmount = (amount: number, type: string) => {
    const sign = (type === 'coin_purchase' || type === 'earning' || type === 'direct_connection_earning') ? '+' : '-';
    return `${sign}₹${Math.abs(amount)}`;
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <View style={styles.transactionCard}>
      <View style={styles.transactionHeader}>
        <View style={[styles.transactionIcon, { backgroundColor: getTransactionColor(item.type) + '20' }]}>
          <MaterialCommunityIcons
            name={getTransactionIcon(item.type) as any}
            size={24}
            color={getTransactionColor(item.type)}
          />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionDescription}>{item.description}</Text>
          <Text style={styles.transactionDate}>{formatDate(item.timestamp)}</Text>
        </View>
        <View style={styles.transactionAmount}>
          <Text style={[styles.amountText, { color: getTransactionColor(item.type) }]}>
            {formatAmount(item.amount, item.type)}
          </Text>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
    </View>
  );

  const renderFilterButton = (filter: string, label: string) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        selectedFilter === filter && styles.activeFilterButton,
      ]}
      onPress={() => {
        setSelectedFilter(filter);
        setCustomDateRange(null);
      }}
    >
      <Text
        style={[
          styles.filterButtonText,
          selectedFilter === filter && styles.activeFilterButtonText,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderCustomDateFilter = () => (
    <View style={styles.customDateContainer}>
      <TouchableOpacity
        style={styles.dateButton}
        onPress={handleCustomDateSelection}
      >
        <Text style={styles.dateButtonText}>
          {customDateRange?.startDate ? 
            customDateRange.startDate.toLocaleDateString('en-IN') : 
            'Last 30 Days'
          }
        </Text>
      </TouchableOpacity>
      
      <Text style={styles.dateRangeText}>to</Text>
      
      <TouchableOpacity
        style={styles.dateButton}
        onPress={handleCustomDateSelection}
      >
        <Text style={styles.dateButtonText}>
          {customDateRange?.endDate ? 
            customDateRange.endDate.toLocaleDateString('en-IN') : 
            'Today'
          }
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return <SkeletonLoader />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Transactions</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.filterScrollView}
        >
          {renderFilterButton('all', 'All')}
          {renderFilterButton('today', 'Today')}
          {renderFilterButton('yesterday', 'Yesterday')}
          {renderFilterButton('thisWeek', 'This Week')}
          {renderFilterButton('thisMonth', 'This Month')}
          <TouchableOpacity
            style={[
              styles.filterButton,
              customDateRange && styles.activeFilterButton,
            ]}
            onPress={() => {
              setSelectedFilter('custom');
              if (!customDateRange) {
                setCustomDateRange({
                  startDate: new Date(),
                  endDate: new Date(),
                });
              }
            }}
          >
            <Text
              style={[
                styles.filterButtonText,
                customDateRange && styles.activeFilterButtonText,
              ]}
            >
              Custom
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Custom Date Range Picker */}
      {selectedFilter === 'custom' && renderCustomDateFilter()}

      {/* Transactions List */}
      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#dc2626']}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.1}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="credit-card-off-outline" size={64} color="#9ca3af" />
            <Text style={styles.emptyTitle}>No transactions found</Text>
            <Text style={styles.emptySubtitle}>
              Your transaction history will appear here
            </Text>
          </View>
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={{ padding: 20 }}>
              <ActivityIndicator size="small" color="#dc2626" />
            </View>
          ) : null
        }
      />

      {/* Date Picker Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showDatePickerModal}
        onRequestClose={() => setShowDatePickerModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date Range</Text>
              <TouchableOpacity 
                onPress={() => setShowDatePickerModal(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            {renderCalendar()}
            
            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowDatePickerModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, styles.applyButton]}
                onPress={applyCustomDateRange}
              >
                <Text style={styles.applyButtonText}>Apply</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  filterContainer: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingVertical: 12,
  },
  filterScrollView: {
    paddingHorizontal: 16,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  activeFilterButton: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  activeFilterButtonText: {
    color: 'white',
  },
  customDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  dateButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
  },
  dateButtonText: {
    fontSize: 14,
    color: '#374151',
    textAlign: 'center',
  },
  dateRangeText: {
    fontSize: 14,
    color: '#6b7280',
    marginHorizontal: 12,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  transactionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  transactionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  amountText: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  statusText: {
    fontSize: 12,
    color: '#6b7280',
    textTransform: 'capitalize',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  dateInputContainer: {
    marginBottom: 16,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1f2937',
    backgroundColor: '#f9fafb',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  applyButton: {
    backgroundColor: '#dc2626',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  // Calendar styles
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#6b7280',
  },
  calendarContainer: {
    marginVertical: 16,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calendarNavButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    minWidth: 40,
    alignItems: 'center',
  },
  calendarNavText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  calendarDayHeaders: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  calendarDayHeader: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: '14.28%',
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 2,
  },
  calendarEmptyDay: {
    width: '14.28%',
    height: 36,
  },
  calendarSelectedStartDay: {
    backgroundColor: '#dc2626',
    borderRadius: 18,
  },
  calendarSelectedEndDay: {
    backgroundColor: '#dc2626',
    borderRadius: 18,
  },
  calendarRangeDay: {
    backgroundColor: '#fee2e2',
  },
  calendarToday: {
    borderWidth: 2,
    borderColor: '#dc2626',
    borderRadius: 18,
  },
  calendarDayText: {
    fontSize: 14,
    color: '#374151',
  },
  calendarSelectedDayText: {
    color: 'white',
    fontWeight: '600',
  },
  calendarTodayText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  dateSelectionStatus: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  dateStatusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 8,
  },
  selectedDatesDisplay: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  selectedDateText: {
    fontSize: 12,
    color: '#6b7280',
  },
});

// Skeleton Styles for Transactions Screen
const skeletonStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 20,
  },
  filterContainer: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingVertical: 12,
  },
  filterScrollView: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  listContainer: {
    padding: 16,
  },
  transactionCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  transactionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
});

export default TransactionsScreen;