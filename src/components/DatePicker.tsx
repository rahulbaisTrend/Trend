import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface DatePickerProps {
  selectedDate?: string;
  onDateChange: (date: string) => void;
  placeholder?: string;
  label?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({
  selectedDate,
  onDateChange,
  placeholder = 'Select date',
  label
}) => {
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState(selectedDate ? new Date(selectedDate) : new Date());

  const formatDisplayDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const handleDateSelect = () => {
    // Format date in local timezone to avoid timezone shift issues
    const year = tempDate.getFullYear();
    const month = String(tempDate.getMonth() + 1).padStart(2, '0');
    const day = String(tempDate.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    onDateChange(formattedDate);
    setShowPicker(false);
  };

  // Generate calendar data
  const generateCalendarData = () => {
    const year = tempDate.getFullYear();
    const month = tempDate.getMonth();
    
    // First day of the month
    const firstDay = new Date(year, month, 1);
    // Last day of the month
    const lastDay = new Date(year, month + 1, 0);
    
    // Start from Sunday of the week containing the first day
    const startDate = new Date(firstDay);
    const dayOfWeek = firstDay.getDay();
    startDate.setDate(firstDay.getDate() - dayOfWeek);
    
    const calendarData = [];
    const currentDate = new Date(startDate);
    
    // Generate 6 weeks of calendar data
    for (let week = 0; week < 6; week++) {
      const weekData = [];
      for (let day = 0; day < 7; day++) {
        const dateObj = new Date(currentDate);
        weekData.push({
          date: dateObj,
          isCurrentMonth: dateObj.getMonth() === month,
          isToday: dateObj.toDateString() === new Date().toDateString(),
          isSelected: dateObj.toDateString() === tempDate.toDateString()
        });
        currentDate.setDate(currentDate.getDate() + 1);
      }
      calendarData.push(weekData);
    }
    
    return calendarData;
  };

  const today = new Date();
  const minDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <View>
      {label && <Text style={styles.label}>{label}</Text>}
      <TouchableOpacity style={styles.dateButton} onPress={() => setShowPicker(true)}>
        <Text style={[
          styles.dateText,
          selectedDate ? styles.selectedText : styles.placeholderText
        ]}>
          {selectedDate ? formatDisplayDate(selectedDate) : placeholder}
        </Text>
        <MaterialCommunityIcons name="calendar" size={20} color="#666" />
      </TouchableOpacity>

      <Modal
        visible={showPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Deadline</Text>
              <TouchableOpacity onPress={() => setShowPicker(false)}>
                <MaterialCommunityIcons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.datePickerContainer}>
              {/* Month navigation */}
              <View style={styles.monthNavigation}>
                <TouchableOpacity onPress={() => {
                  const newDate = new Date(tempDate);
                  newDate.setMonth(newDate.getMonth() - 1);
                  setTempDate(newDate);
                }} style={styles.monthButton}>
                  <MaterialCommunityIcons name="chevron-left" size={24} color="#dc2626" />
                </TouchableOpacity>
                
                <Text style={styles.monthText}>
                  {tempDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                </Text>
                
                <TouchableOpacity onPress={() => {
                  const newDate = new Date(tempDate);
                  newDate.setMonth(newDate.getMonth() + 1);
                  setTempDate(newDate);
                }} style={styles.monthButton}>
                  <MaterialCommunityIcons name="chevron-right" size={24} color="#dc2626" />
                </TouchableOpacity>
              </View>

              {/* Week day headers */}
              <View style={styles.weekDaysHeader}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                  <Text key={day} style={styles.weekDayText}>{day}</Text>
                ))}
              </View>

              {/* Calendar grid */}
              <View style={styles.calendarGrid}>
                {generateCalendarData().map((week, weekIndex) => (
                  <View key={weekIndex} style={styles.weekRow}>
                    {week.map((dayData, dayIndex) => (
                      <TouchableOpacity
                        key={dayIndex}
                        style={[
                          styles.dayCell,
                          dayData.isSelected && styles.selectedDay,
                          dayData.isToday && !dayData.isSelected && styles.todayDay
                        ]}
                        onPress={() => setTempDate(new Date(dayData.date))}
                        disabled={!dayData.isCurrentMonth}
                      >
                        <Text style={[
                          styles.dayText,
                          !dayData.isCurrentMonth && styles.outsideMonthText,
                          dayData.isSelected && styles.selectedDayText,
                          dayData.isToday && !dayData.isSelected && styles.todayDayText
                        ]}>
                          {dayData.date.getDate()}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ))}
              </View>
              
              <View style={styles.buttonContainer}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => setShowPicker(false)}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.confirmButton} onPress={handleDateSelect}>
                  <Text style={styles.confirmButtonText}>Confirm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a202c',
    marginBottom: 8,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  dateText: {
    fontSize: 16,
    flex: 1,
  },
  selectedText: {
    color: '#1a202c',
    fontWeight: '500',
  },
  placeholderText: {
    color: '#9ca3af',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    margin: 20,
    padding: 20,
    maxWidth: 350,
    width: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a202c',
  },
  datePickerContainer: {
    alignItems: 'center',
  },
  dateDisplay: {
    fontSize: 18,
    fontWeight: '500',
    color: '#1a202c',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6b7280',
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 10,
    backgroundColor: '#dc2626',
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ffffff',
  },
  monthNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  monthButton: {
    padding: 8,
  },
  monthText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a202c',
    textAlign: 'center',
  },
  weekDaysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
    paddingHorizontal: 5,
  },
  weekDayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
    textAlign: 'center',
    width: 40,
  },
  calendarGrid: {
    marginBottom: 20,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 5,
  },
  dayCell: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  selectedDay: {
    backgroundColor: '#dc2626',
  },
  todayDay: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  dayText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1a202c',
  },
  selectedDayText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  todayDayText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  outsideMonthText: {
    color: '#d1d5db',
  },
});