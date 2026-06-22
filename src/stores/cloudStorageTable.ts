import { defineStore } from 'pinia';
import { computed, reactive, ref } from 'vue';
import {
  getRegionRateTemplate,
  type AuthUser,
  type CloudStorageRecord,
  type CloudStorageRecordInput,
  type CloudStorageRecordVersion,
  type Region,
} from '@/domain/cloudStorageMetrics';
import {
  CloudStorageApiError,
  createRecord,
  duplicateRecord,
  getCurrentUser,
  getRecordVersions,
  getRecords,
  login,
  logout,
  overwriteRecord,
} from '@/services/cloudStorageApi';

type ErrorCode =
  | ''
  | 'AUTH_REQUIRED'
  | 'INVALID_CREDENTIALS'
  | 'VERSION_CONFLICT'
  | 'NETWORK_ERROR'
  | 'INVALID_NAME'
  | 'INVALID_REGION'
  | 'UNKNOWN_ERROR'
  | string;

function createDefaultDraft(): CloudStorageRecordInput {
  const template = getRegionRateTemplate('domestic');

  return {
    name: '',
    region: 'domestic',
    deviceTargetSales: 0,
    paidDeviceCount: 0,
    deviceSurvivalRate: 0.8,
    cloudPrice: 0,
    cloudCostRate: template.cloudCostRate,
    feeRate: template.feeRate,
    refundRate: template.refundRate,
    note: '',
  };
}

function inputFromRecord(record: CloudStorageRecord): CloudStorageRecordInput {
  const version = record.latestVersion;

  return {
    name: version.name,
    region: version.region,
    deviceTargetSales: version.deviceTargetSales,
    paidDeviceCount: version.paidDeviceCount,
    deviceSurvivalRate: version.deviceSurvivalRate,
    cloudPrice: version.cloudPrice,
    cloudCostRate: version.cloudCostRate,
    feeRate: version.feeRate,
    refundRate: version.refundRate,
    note: version.note,
  };
}

function applyRegionTemplate(input: CloudStorageRecordInput, region: Region): void {
  const template = getRegionRateTemplate(region);
  input.region = region;
  input.cloudCostRate = template.cloudCostRate;
  input.feeRate = template.feeRate;
  input.refundRate = template.refundRate;
}

function messageForError(code: string): string {
  const messages: Record<string, string> = {
    AUTH_REQUIRED: '请先登录后再编辑。',
    INVALID_CREDENTIALS: '账号或密码错误。',
    VERSION_CONFLICT: '当前行已被别人更新，请刷新后再试。',
    NETWORK_ERROR: '网络连接失败，请稍后重试。',
    INVALID_NAME: '请填写名称。',
    INVALID_REGION: '请选择地区。',
  };

  return messages[code] ?? '操作失败，请检查输入后重试。';
}

export const useCloudStorageTableStore = defineStore('cloudStorageTable', () => {
  const user = ref<AuthUser | null>(null);
  const records = ref<CloudStorageRecord[]>([]);
  const versionsByRecordId = reactive<Record<string, CloudStorageRecordVersion[]>>({});
  const draft = reactive<CloudStorageRecordInput>(createDefaultDraft());
  const editingByRecordId = reactive<Record<string, CloudStorageRecordInput>>({});
  const loading = ref<boolean>(false);
  const saving = ref<boolean>(false);
  const errorCode = ref<ErrorCode>('');

  const canEdit = computed(() => user.value !== null);
  const errorMessage = computed(() =>
    errorCode.value ? messageForError(errorCode.value) : '',
  );

  function setErrorCode(code: string): void {
    errorCode.value = code;
  }

  function clearError(): void {
    errorCode.value = '';
  }

  function applyError(error: unknown): void {
    if (error instanceof CloudStorageApiError) {
      setErrorCode(error.code);
      return;
    }

    setErrorCode('UNKNOWN_ERROR');
  }

  function resetDraft(): void {
    Object.assign(draft, createDefaultDraft());
  }

  function setDraftRegion(region: Region): void {
    applyRegionTemplate(draft, region);
  }

  function setEditRegion(recordId: string, region: Region): void {
    const input = editingByRecordId[recordId];

    if (input) {
      applyRegionTemplate(input, region);
    }
  }

  async function initialize(): Promise<void> {
    loading.value = true;
    clearError();

    try {
      const [currentUser, nextRecords] = await Promise.all([getCurrentUser(), getRecords()]);
      user.value = currentUser;
      records.value = nextRecords;
    } catch (error) {
      applyError(error);
    } finally {
      loading.value = false;
    }
  }

  async function submitLogin(username: string, password: string): Promise<void> {
    clearError();

    try {
      user.value = await login(username, password);
    } catch (error) {
      applyError(error);
    }
  }

  async function submitLogout(): Promise<void> {
    clearError();

    try {
      await logout();
      user.value = null;
    } catch (error) {
      applyError(error);
    }
  }

  async function submitCreate(): Promise<void> {
    saving.value = true;
    clearError();

    try {
      const record = await createRecord({ ...draft });
      records.value = [record, ...records.value];
      resetDraft();
    } catch (error) {
      applyError(error);
    } finally {
      saving.value = false;
    }
  }

  function startEdit(record: CloudStorageRecord): void {
    editingByRecordId[record.id] = inputFromRecord(record);
  }

  function cancelEdit(recordId: string): void {
    delete editingByRecordId[recordId];
  }

  async function saveOverwrite(record: CloudStorageRecord): Promise<void> {
    const input = editingByRecordId[record.id];

    if (!input) {
      return;
    }

    saving.value = true;
    clearError();

    try {
      const updated = await overwriteRecord(record.id, record.latestVersionId, { ...input });
      records.value = records.value.map((item) => (item.id === updated.id ? updated : item));
      cancelEdit(record.id);
    } catch (error) {
      applyError(error);
    } finally {
      saving.value = false;
    }
  }

  async function saveDuplicate(record: CloudStorageRecord): Promise<void> {
    const input = editingByRecordId[record.id];

    if (!input) {
      return;
    }

    saving.value = true;
    clearError();

    try {
      const duplicate = await duplicateRecord(record.id, record.latestVersionId, { ...input });
      records.value = [duplicate, ...records.value];
      cancelEdit(record.id);
    } catch (error) {
      applyError(error);
    } finally {
      saving.value = false;
    }
  }

  async function loadVersions(recordId: string): Promise<void> {
    clearError();

    try {
      versionsByRecordId[recordId] = await getRecordVersions(recordId);
    } catch (error) {
      applyError(error);
    }
  }

  return {
    user,
    records,
    versionsByRecordId,
    draft,
    editingByRecordId,
    loading,
    saving,
    errorCode,
    canEdit,
    errorMessage,
    setErrorCode,
    clearError,
    setDraftRegion,
    setEditRegion,
    initialize,
    submitLogin,
    submitLogout,
    submitCreate,
    startEdit,
    cancelEdit,
    saveOverwrite,
    saveDuplicate,
    loadVersions,
  };
});
