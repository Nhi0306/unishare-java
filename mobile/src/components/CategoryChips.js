import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { colors, radius } from '../theme';

export default function CategoryChips({
  categories = [],
  selectedId,
  onSelect,
  allLabel = 'Tất cả',
}) {
  return (
    <ScrollView
      contentContainerStyle={styles.content}
      horizontal
      showsHorizontalScrollIndicator={false}
    >
      <Pressable
        onPress={() => onSelect(null)}
        style={[styles.chip, selectedId == null && styles.selectedChip]}
      >
        <Text style={[styles.label, selectedId == null && styles.selectedLabel]}>
          {allLabel}
        </Text>
      </Pressable>

      {categories.map((category) => {
        const selected = selectedId === category.id;

        return (
          <Pressable
            key={category.id}
            onPress={() => onSelect(category.id)}
            style={[styles.chip, selected && styles.selectedChip]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>
              {category.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  selectedChip: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  selectedLabel: {
    color: '#FFFFFF',
  },
});
