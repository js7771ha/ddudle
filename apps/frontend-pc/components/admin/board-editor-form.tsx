'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { createAdminBoard, updateAdminBoard } from './admin-api';
import type {
  AdminBoard,
  AdminBoardCreateRequest,
  AdminBoardEditorValues,
  AdminBoardUpdateRequest,
} from './admin-types';

type BoardEditorFormProps = {
  mode: 'create' | 'edit';
  initialBoard?: AdminBoard;
  submitLabel: string;
  editSlug?: string;
  availableParents?: AdminBoard[];
  selectedParentId?: number | null;
};

const defaultBoardValues: AdminBoardEditorValues = {
  name: '',
  slug: '',
  sortOrder: 0,
  isActive: true,
  identityMode: 'NICKNAME',
  readRule: 'PUBLIC',
  writeRule: 'VERIFIED_MEMBER',
  boardTopAd: false,
  boardListMiddleAd: false,
  postTopAd: false,
  postBottomAd: false,
};

export function BoardEditorForm({
  mode,
  initialBoard,
  submitLabel,
  editSlug,
  availableParents = [],
  selectedParentId,
}: BoardEditorFormProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const values = initialBoard ?? defaultBoardValues;
  const parentOptions = availableParents.filter((board) => board.depth < 3);
  const [selectedParentIdValue, setSelectedParentIdValue] = useState(() =>
    resolveSelectedParentId(selectedParentId, parentOptions),
  );
  const selectedParent = parentOptions.find((board) => String(board.id) === selectedParentIdValue) ?? null;
  const createDepth = selectedParent ? selectedParent.depth + 1 : 1;
  const submitAction = resolveSubmitAction({ mode, initialBoard, editSlug });

  return (
    <form
      data-board-editor-form="true"
      style={formStyle}
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);

        let payload: AdminBoardCreateRequest | AdminBoardUpdateRequest;

        try {
          payload = mode === 'create'
            ? readBoardCreatePayload(formData, parentOptions)
            : readBoardUpdatePayload(formData);
        } catch (caughtError: unknown) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : '게시판 입력값을 확인해 주세요.',
          );
          setNotice(null);
          return;
        }

        startTransition(() => {
          void submitAction(payload)
            .then((result) => {
              if (isAdminBoard(result)) {
                const nextPath = mode === 'create'
                  ? '/admin/boards'
                  : `/admin/boards/${encodeURIComponent(result.pathSlug)}`;
                router.push(nextPath);
                router.refresh();
                return;
              }

              setNotice(mode === 'create' ? '게시판을 생성했습니다.' : '게시판을 저장했습니다.');
              setError(null);
            })
            .catch((caughtError: unknown) => {
              setError(
                caughtError instanceof Error
                  ? caughtError.message
                  : mode === 'create'
                    ? '게시판 생성에 실패했습니다.'
                    : '게시판 저장에 실패했습니다.',
              );
              setNotice(null);
            });
        });
      }}
    >
      <div style={introPanelStyle}>
        <div style={{ display: 'grid', gap: '6px' }}>
          <strong style={{ fontSize: '15px', color: '#0f172a' }}>
            {mode === 'create' ? '게시판 생성' : '게시판 편집'}
          </strong>
          <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.6, color: '#667085' }}>
            slug는 게시판 주소와 운영 링크의 기준이 됩니다. 저장 전 권한 정책과 광고 노출 조합을 함께 확인하세요.
          </p>
        </div>
        {notice ? <p style={noticeStyle}>{notice}</p> : null}
        {error ? <p style={errorStyle}>{error}</p> : null}
      </div>

      {mode === 'create' ? (
        <div style={helperPanelStyle}>
          <div style={helperPanelHeaderStyle}>
            <strong style={{ fontSize: '13px', color: '#0f172a' }}>트리 위치</strong>
            <span style={helperPillStyle}>{createDepth}depth</span>
          </div>
          <label style={controlLabelStyle}>
            <span>상위 게시판</span>
            <select
              name="parentId"
              defaultValue={selectedParentIdValue}
              disabled={isPending}
              onChange={(event) => {
                setSelectedParentIdValue(event.currentTarget.value);
              }}
              style={selectStyle}
            >
              <option value="">최상위 게시판 (1depth)</option>
              {parentOptions.map((board) => (
                <option key={board.id} value={String(board.id)}>
                  {board.name} · {board.pathSlug}
                </option>
              ))}
            </select>
          </label>
          <p style={helperTextStyle}>
            {selectedParent
              ? `선택한 부모 아래에 ${createDepth}depth 게시판이 생성됩니다.`
              : '부모를 선택하지 않으면 최상위 1depth 게시판이 생성됩니다.'}
          </p>
        </div>
      ) : null}

      {mode === 'edit' && initialBoard ? (
        <div style={helperPanelStyle}>
          <div style={helperPanelHeaderStyle}>
            <strong style={{ fontSize: '13px', color: '#0f172a' }}>트리 고정 정보</strong>
            <span style={helperPillStyle}>{initialBoard.depth}depth</span>
          </div>
          <div style={metaGridStyle}>
            <span style={metaTextStyle}>경로: {initialBoard.pathSlug}</span>
            <span style={metaTextStyle}>
              상위 게시판: {initialBoard.parentId === null ? '최상위 게시판' : `보드 ID ${initialBoard.parentId}`}
            </span>
          </div>
          <p style={helperTextStyle}>
            slug, depth, parent는 공개 라우팅 안정성을 위해 편집할 수 없습니다.
          </p>
        </div>
      ) : null}

      <div style={fieldGridStyle}>
        <label style={controlLabelStyle}>
          <span>게시판 이름</span>
          <input
            name="name"
            type="text"
            defaultValue={values.name}
            required
            disabled={isPending}
            placeholder="예: 자유게시판"
            style={inputStyle}
          />
        </label>
        <label style={controlLabelStyle}>
          <span>slug</span>
          <input
            name="slug"
            type="text"
            defaultValue={values.slug}
            required
            disabled={isPending}
            placeholder="예: free"
            readOnly={mode === 'edit'}
            aria-readonly={mode === 'edit'}
            style={mode === 'edit' ? readOnlyInputStyle : inputStyle}
          />
        </label>
        <label style={controlLabelStyle}>
          <span>정렬 순서</span>
          <input
            name="sortOrder"
            type="number"
            defaultValue={String(values.sortOrder)}
            required
            disabled={isPending}
            style={inputStyle}
          />
        </label>
      </div>

      <div style={fieldGridStyle}>
        <label style={controlLabelStyle}>
          <span>작성자 표기</span>
          <select
            name="identityMode"
            defaultValue={values.identityMode}
            disabled={isPending}
            style={selectStyle}
          >
            <option value="NICKNAME">닉네임</option>
            <option value="PUBLIC_ANONYMOUS">익명</option>
            <option value="REAL_NAME">실명</option>
          </select>
        </label>
        <label style={controlLabelStyle}>
          <span>읽기 권한</span>
          <select
            name="readRule"
            defaultValue={values.readRule}
            disabled={isPending}
            style={selectStyle}
          >
            <option value="PUBLIC">전체 공개</option>
            <option value="VERIFIED_MEMBER">인증 회원</option>
          </select>
        </label>
        <label style={controlLabelStyle}>
          <span>쓰기 권한</span>
          <select
            name="writeRule"
            defaultValue={values.writeRule}
            disabled={isPending}
            style={selectStyle}
          >
            <option value="VERIFIED_MEMBER">인증 회원</option>
          </select>
        </label>
      </div>

      <div style={togglePanelStyle}>
        <strong style={{ fontSize: '13px', color: '#0f172a' }}>상태 및 광고 노출</strong>
        <div style={toggleGridStyle}>
          <label style={checkboxLabelStyle}>
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={values.isActive}
              disabled={isPending}
            />
            게시판 활성화
          </label>
        </div>
        <div style={adGroupGridStyle}>
          <section style={adGroupStyle}>
            <strong style={adGroupTitleStyle}>게시판 광고</strong>
            <div style={toggleGridStyle}>
              <label style={checkboxLabelStyle}>
                <input
                  type="checkbox"
                  name="boardTopAd"
                  defaultChecked={values.boardTopAd}
                  disabled={isPending}
                />
                게시판 상단
              </label>
              <label style={checkboxLabelStyle}>
                <input
                  type="checkbox"
                  name="boardListMiddleAd"
                  defaultChecked={values.boardListMiddleAd}
                  disabled={isPending}
                />
                게시판 리스트
              </label>
            </div>
          </section>
          <section style={adGroupStyle}>
            <strong style={adGroupTitleStyle}>본문 광고</strong>
            <div style={toggleGridStyle}>
              <label style={checkboxLabelStyle}>
                <input
                  type="checkbox"
                  name="postTopAd"
                  defaultChecked={values.postTopAd}
                  disabled={isPending}
                />
                본문 상단
              </label>
              <label style={checkboxLabelStyle}>
                <input
                  type="checkbox"
                  name="postBottomAd"
                  defaultChecked={values.postBottomAd}
                  disabled={isPending}
                />
                본문 하단
              </label>
            </div>
          </section>
        </div>
      </div>

      <div style={actionsStyle}>
        <button
          type="submit"
          disabled={isPending}
          style={{
            ...submitButtonStyle,
            cursor: isPending ? 'progress' : 'pointer',
          }}
        >
          {isPending ? '저장 중...' : submitLabel}
        </button>
      </div>
    </form>
  );
}

export function resolveSubmitAction({
  mode,
  initialBoard,
  editSlug,
}: Pick<BoardEditorFormProps, 'mode' | 'initialBoard' | 'editSlug'>) {
  if (mode === 'edit') {
    const boardSlug = editSlug ?? initialBoard?.pathSlug ?? initialBoard?.slug;

    if (!boardSlug) {
      throw new Error('게시판 저장 경로를 확인할 수 없습니다.');
    }

    return (payload: AdminBoardCreateRequest | AdminBoardUpdateRequest) =>
      updateAdminBoard(boardSlug, payload as AdminBoardUpdateRequest);
  }

  return (payload: AdminBoardCreateRequest | AdminBoardUpdateRequest) =>
    createAdminBoard(payload as AdminBoardCreateRequest);
}

function isAdminBoard(value: unknown): value is AdminBoard {
  return typeof value === 'object'
    && value !== null
    && 'pathSlug' in value
    && typeof value.pathSlug === 'string';
}

function readBoardEditorValues(formData: FormData): AdminBoardEditorValues {
  const name = String(formData.get('name') ?? '').trim();
  const slug = String(formData.get('slug') ?? '').trim();
  const sortOrderValue = Number(formData.get('sortOrder'));

  if (!name) {
    throw new Error('게시판 이름을 입력해 주세요.');
  }

  if (!slug) {
    throw new Error('slug를 입력해 주세요.');
  }

  if (!Number.isFinite(sortOrderValue)) {
    throw new Error('정렬 순서는 숫자로 입력해 주세요.');
  }

  return {
    name,
    slug,
    sortOrder: sortOrderValue,
    isActive: formData.get('isActive') === 'on',
    identityMode: String(formData.get('identityMode')) as AdminBoardEditorValues['identityMode'],
    readRule: String(formData.get('readRule')) as AdminBoardEditorValues['readRule'],
    writeRule: String(formData.get('writeRule')) as AdminBoardEditorValues['writeRule'],
    boardTopAd: formData.get('boardTopAd') === 'on',
    boardListMiddleAd: formData.get('boardListMiddleAd') === 'on',
    postTopAd: formData.get('postTopAd') === 'on',
    postBottomAd: formData.get('postBottomAd') === 'on',
  };
}

function readBoardCreatePayload(
  formData: FormData,
  availableParents: AdminBoard[],
): AdminBoardCreateRequest {
  const values = readBoardEditorValues(formData);
  const rawParentId = String(formData.get('parentId') ?? '').trim();

  if (!rawParentId) {
    return {
      ...values,
      depth: 1,
      parentId: null,
    };
  }

  const parentId = Number(rawParentId);
  const parent = availableParents.find((board) => board.id === parentId);

  if (!Number.isInteger(parentId) || !parent) {
    throw new Error('상위 게시판을 다시 선택해 주세요.');
  }

  return {
    ...values,
    depth: parent.depth + 1,
    parentId,
  };
}

function readBoardUpdatePayload(formData: FormData): AdminBoardUpdateRequest {
  const editableValues = readBoardEditorValues(formData);

  return {
    name: editableValues.name,
    sortOrder: editableValues.sortOrder,
    isActive: editableValues.isActive,
    identityMode: editableValues.identityMode,
    readRule: editableValues.readRule,
    writeRule: editableValues.writeRule,
    boardTopAd: editableValues.boardTopAd,
    boardListMiddleAd: editableValues.boardListMiddleAd,
    postTopAd: editableValues.postTopAd,
    postBottomAd: editableValues.postBottomAd,
  };
}

function resolveSelectedParentId(
  selectedParentId: number | null | undefined,
  availableParents: AdminBoard[],
) {
  if (selectedParentId == null) {
    return '';
  }

  return availableParents.some((board) => board.id === selectedParentId)
    ? String(selectedParentId)
    : '';
}

const formStyle = {
  display: 'grid',
  gap: '20px',
};

const introPanelStyle = {
  display: 'grid',
  gap: '10px',
  padding: '18px 20px',
  borderRadius: '4px',
  border: '1px solid rgba(15, 23, 42, 0.08)',
  background: '#f8fafc',
};

const fieldGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: '14px',
};

const controlLabelStyle = {
  display: 'grid',
  gap: '8px',
  fontSize: '13px',
  fontWeight: 700,
  color: '#334155',
};

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: '2px',
  border: '1px solid rgba(15, 23, 42, 0.12)',
  background: '#ffffff',
  fontSize: '14px',
  color: '#0f172a',
};

const readOnlyInputStyle = {
  ...inputStyle,
  background: '#f8fafc',
  color: '#475467',
};

const selectStyle = inputStyle;

const helperPanelStyle = {
  display: 'grid',
  gap: '12px',
  padding: '18px 20px',
  borderRadius: '4px',
  border: '1px solid rgba(15, 23, 42, 0.08)',
  background: '#ffffff',
};

const helperPanelHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '12px',
};

const helperPillStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '4px 10px',
  borderRadius: '2px',
  background: '#e0f2fe',
  color: '#075985',
  fontSize: '12px',
  fontWeight: 800,
};

const helperTextStyle = {
  margin: 0,
  fontSize: '13px',
  lineHeight: 1.6,
  color: '#667085',
};

const metaGridStyle = {
  display: 'grid',
  gap: '6px',
};

const metaTextStyle = {
  fontSize: '13px',
  color: '#334155',
  lineHeight: 1.5,
};

const togglePanelStyle = {
  display: 'grid',
  gap: '12px',
  padding: '18px 20px',
  borderRadius: '4px',
  border: '1px solid rgba(15, 23, 42, 0.08)',
  background: '#ffffff',
};

const toggleGridStyle = {
  display: 'flex',
  flexWrap: 'wrap' as const,
  gap: '12px',
};

const adGroupGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
  gap: '12px',
};

const adGroupStyle = {
  display: 'grid',
  gap: '10px',
  padding: '14px',
  borderRadius: '4px',
  border: '1px solid rgba(15, 23, 42, 0.08)',
  background: '#f8fafc',
};

const adGroupTitleStyle = {
  fontSize: '13px',
  color: '#0f172a',
};

const checkboxLabelStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  padding: '10px 12px',
  borderRadius: '2px',
  background: '#f8fafc',
  color: '#0f172a',
  fontSize: '13px',
  fontWeight: 600,
};

const actionsStyle = {
  display: 'flex',
  justifyContent: 'flex-end',
};

const submitButtonStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: '160px',
  padding: '12px 16px',
  borderRadius: '2px',
  border: 0,
  background: 'var(--primary)',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 700,
};

const noticeStyle = {
  margin: 0,
  padding: '12px 14px',
  borderRadius: '4px',
  background: '#ecfdf5',
  color: '#166534',
  fontWeight: 700,
  fontSize: '13px',
};

const errorStyle = {
  margin: 0,
  padding: '12px 14px',
  borderRadius: '4px',
  background: '#fef2f2',
  color: '#b91c1c',
  fontWeight: 700,
  fontSize: '13px',
};
