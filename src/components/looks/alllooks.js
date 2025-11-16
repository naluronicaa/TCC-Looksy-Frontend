import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, Image, Modal, Pressable,
  TextInput, ActivityIndicator, ScrollView, Alert, Platform
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { deletarLook, atualizarLook } from '../../services/looksService';
import styles from '../../styles/lookscard-style';

const parseDateYYYYMMDD = (s) => {
  if (!s) return null;
  const [y, m, d] = s.split(/[ T]/)[0].split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};
const toYYYYMMDD = (date) => {
  if (!date) return null;
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, '0');
  const d = `${date.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function LookCard({ look, onDelete, onUpdate }) {
  const [isModalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const [lookState, setLookState] = useState(look);
  const [titulo, setTitulo] = useState(look.titulo || look.title || '');
  const [descricao, setDescricao] = useState(look.descricao || look.description || '');
  const [dataUsoDate, setDataUsoDate] = useState(parseDateYYYYMMDD(look.data_uso) || null);

  const [pickerVisible, setPickerVisible] = useState(false);

  const openModal = () => {
    setTitulo(lookState.titulo || '');
    setDescricao(lookState.descricao || '');
    setDataUsoDate(parseDateYYYYMMDD(lookState.data_uso) || null);
    setModalVisible(true);
  };
  const closeModal = () => setModalVisible(false);

  const handleDelete = async () => {
    Alert.alert('Excluir Look', 'Tem certeza que deseja excluir este look?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletarLook(lookState.id);
            closeModal();
            onDelete?.(lookState.id);
          } catch (err) {
            //console.log('Erro', err.response?.data?.message || err.message);
          }
        },
      },
    ]);
  };

  const handleSave = async () => {
    if (!titulo.trim()) {
      Alert.alert('Validação', 'Informe um título para o look.');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        titulo: titulo.trim(),
        descricao: descricao ?? '',
        data_uso: dataUsoDate ? toYYYYMMDD(dataUsoDate) : null,
      };
      const resp = await atualizarLook(lookState.id, payload);
      const atualizado = resp?.look || { ...lookState, ...payload };

      setLookState(atualizado);
      onUpdate?.(atualizado);
      setSaving(false);
      Alert.alert('Sucesso', 'Look atualizado com sucesso!');
      closeModal();
    } catch (err) {
      setSaving(false);
      Alert.alert('Erro ao atualizar', err.response?.data?.message || err.message);
    }
  };

  return (
    <>
      <TouchableOpacity style={styles.card} onPress={openModal} activeOpacity={0.9}>
        <View style={styles.imageWrap}>
          <Image
            source={
              lookState.imagem_uri?.startsWith('data:image')
                ? { uri: lookState.imagem_uri }
                : lookState.img || require('../../../assets/placeholders/clothes-placeholder.jpg')
            }
            style={styles.cardImage}
          />
          <TouchableOpacity style={styles.editBadge} onPress={openModal} accessibilityLabel="Editar look">
            <Ionicons name="create-outline" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
        <Text style={styles.cardTitle}>{lookState.titulo || lookState.title}</Text>
        {!!(lookState.descricao || lookState.description) && (
          <Text style={styles.cardDesc}>{lookState.descricao || lookState.description}</Text>
        )}
      </TouchableOpacity>

      <Modal visible={isModalVisible} transparent animationType="slide" onRequestClose={closeModal}>
        <Pressable style={styles.overlay} onPress={closeModal}>
          <Pressable onPress={() => {}} style={styles.sheet}>
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>Editar look</Text>
              <TouchableOpacity onPress={closeModal}>
                <Ionicons name="close" size={22} color="#331307" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              
              <Image
                source={
                  lookState.imagem_uri?.startsWith('data:image')
                    ? { uri: lookState.imagem_uri }
                    : lookState.img || require('../../../assets/placeholders/clothes-placeholder.jpg')
                }
                style={styles.modalImage}
              />

              <Text style={styles.label}>Título *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex: Look para reunião"
                value={titulo}
                onChangeText={setTitulo}
              />

              <Text style={styles.label}>Descrição</Text>
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                placeholder="Detalhe o look"
                value={descricao}
                onChangeText={setDescricao}
                multiline
              />

              <Text style={styles.label}>Data de uso</Text>
              <TouchableOpacity
                style={styles.dateField}
                onPress={() => setPickerVisible(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="calendar-outline" size={18} color="#331307" style={{ marginRight: 8 }} />
                <Text style={styles.dateFieldText}>
                  {dataUsoDate ? dataUsoDate.toLocaleDateString('pt-BR') : 'Selecionar data'}
                </Text>
                {dataUsoDate && (
                  <TouchableOpacity onPress={() => setDataUsoDate(null)} style={styles.clearDate}>
                    <Ionicons name="close-circle" size={18} color="#966D46" />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>

              {pickerVisible && (
                <DateTimePicker
                  value={dataUsoDate || new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, selectedDate) => {
                    if (Platform.OS === 'android') setPickerVisible(false);
                    if (event.type === 'dismissed') return;
                    setDataUsoDate(selectedDate);
                  }}
                />
              )}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.btn} onPress={closeModal} disabled={saving}>
                  <Text style={styles.btnText}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnPrimary]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnTextPrimary}>Salvar</Text>}
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.deleteButton} onPress={handleDelete} disabled={saving}>
                <Ionicons name="trash-outline" size={18} color="#fff" />
                <Text style={styles.deleteButtonText}>Excluir</Text>
              </TouchableOpacity>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
