import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Platform,
  TouchableOpacity,
  FlatList,
  Dimensions,
} from 'react-native';
import {
  Searchbar,
  Card,
  Button,
  Avatar,
  Chip,
  Surface,
  ActivityIndicator,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
// Modern design without external gradient dependencies
import { NavigationProp } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';

const { width } = Dimensions.get('window');

interface SearchScreenProps {
  navigation: NavigationProp<any>;
}

export default function SearchScreen({ navigation }: SearchScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    // TODO: Implement actual search API call
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#dc2626" barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>AI Creator Search</Text>
        <Text style={styles.headerSubtitle}>Find creators with AI</Text>
      </View>

      <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.scrollContent}>
        {/* Search Section */}
        <View style={styles.searchSection}>
          <Searchbar
            placeholder="Search creators with AI..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchBar}
            inputStyle={styles.searchInput}
            iconColor="#dc2626"
            onSubmitEditing={handleSearch}
          />
          
          {/* Quick Search Tags */}
          <View style={styles.quickTags}>
            <Text style={styles.quickTagsTitle}>Popular Searches:</Text>
            <View style={styles.tagsContainer}>
              {['Beauty influencers', 'Food vloggers', 'Tech reviewers', 'UGC creators'].map((tag) => (
                <Chip
                  key={tag}
                  mode="outlined"
                  onPress={() => setSearchQuery(tag)}
                  style={styles.tag}
                  textStyle={styles.tagText}
                >
                  {tag}
                </Chip>
              ))}
            </View>
          </View>
        </View>

        {/* Search Results */}
        {results.length > 0 && (
          <View style={styles.resultsSection}>
            <Text style={styles.sectionTitle}>Search Results</Text>
            {/* Results will be rendered here */}
          </View>
        )}

        {/* No Results */}
        {!loading && searchQuery && results.length === 0 && (
          <View style={styles.noResults}>
            <MaterialCommunityIcons name="magnify" size={64} color="#9ca3af" />
            <Text style={styles.noResultsText}>No creators found</Text>
            <Text style={styles.noResultsSubtext}>Try a different search term</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#dc2626',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#fca5a5',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  searchSection: {
    padding: 16,
  },
  searchBar: {
    elevation: 2,
    borderRadius: 12,
    marginBottom: 16,
  },
  searchInput: {
    fontSize: 16,
  },
  quickTags: {
    marginTop: 8,
  },
  quickTagsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#ffffff',
    borderColor: '#dc2626',
  },
  tagText: {
    color: '#dc2626',
    fontSize: 12,
  },
  resultsSection: {
    padding: 16,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  noResults: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 64,
  },
  noResultsText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
    marginBottom: 8,
  },
  noResultsSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
  },
});