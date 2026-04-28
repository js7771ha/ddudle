'use client';

import { useState, useTransition } from 'react';
import { updateAdminBoard } from './admin-api';
import type { AdminBoard, AdminBoardEditorInput } from './admin-types';

type BoardEditorFormProps = {
  mode: 'create' | 'edit';
  initialBoard?: AdminBoard;
  submitLabel: string;
  onSubmit?: (payload: AdminBoardEditorInput) => Promise<unknown>;
  editSlug?: string;
};

const defaultBoardValues: AdminBoardEditorInput = {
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
  onSubmit,
  editSlug,
}: BoardEditorFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const values = initialBoard ?? defaultBoardValues;
  const submitAction = resolveSubmitAction({ mode, onSubmit, initialBoard, editSlug });

  return (
    <form
      data-board-editor-form="true"
      style={formStyle}
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);

        let payload: AdminBoardEditorInput;

        try {
          payload = readBoardEditorPayload(formData);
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
              if (mode === 'edit' && isAdminBoard(result) && typeof window !== 'undefined') {
                window.location.assign(`/admin/boards/${result.slug}`);
                return;
              }

              setNotice(mode === 'create' ? '게시판을 생성하는 중입니다.' : '게시판을 저장하는 중입니다.');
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
            style={inputStyle}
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

function resolveSubmitAction({
  mode,
  onSubmit,
  initialBoard,
  editSlug,
}: Pick<BoardEditorFormProps, 'mode' | 'onSubmit' | 'initialBoard' | 'editSlug'>) {
  if (onSubmit) {
    return onSubmit;
  }

  if (mode === 'edit') {
    const boardSlug = editSlug ?? initialBoard?.slug;

    if (!boardSlug) {
      throw new Error('게시판 저장 경로를 확인할 수 없습니다.');
    }

    return (payload: AdminBoardEditorInput) => updateAdminBoard(boardSlug, payload);
  }

  throw new Error('게시판 저장 핸들러가 설정되지 않았습니다.');
}

function isAdminBoard(value: unknown): value is AdminBoard {
  return typeof value === 'object'
    && value !== null
    && 'slug' in value
    && typeof value.slug === 'string';
}

function readBoardEditorPayload(formData: FormData): AdminBoardEditorInput {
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
    identityMode: String(formData.get('identityMode')) as AdminBoardEditorInput['identityMode'],
    readRule: String(formData.get('readRule')) as AdminBoardEditorInput['readRule'],
    writeRule: String(formData.get('writeRule')) as AdminBoardEditorInput['writeRule'],
    boardTopAd: formData.get('boardTopAd') === 'on',
    boardListMiddleAd: formData.get('boardListMiddleAd') === 'on',
    postTopAd: formData.get('postTopAd') === 'on',
    postBottomAd: formData.get('postBottomAd') === 'on',
  };
}

const formStyle = {
  display: 'grid',
  gap: '20px',
};

const introPanelStyle = {
  display: 'grid',
  gap: '10px',
  padding: '18px 20px',
  borderRadius: '18px',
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
  borderRadius: '14px',
  border: '1px solid rgba(15, 23, 42, 0.12)',
  background: '#ffffff',
  fontSize: '14px',
  color: '#0f172a',
};

const selectStyle = inputStyle;

const togglePanelStyle = {
  display: 'grid',
  gap: '12px',
  padding: '18px 20px',
  borderRadius: '18px',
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
  borderRadius: '16px',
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
  borderRadius: '12px',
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
  borderRadius: '14px',
  border: 0,
  background: '#0f172a',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 700,
};

const noticeStyle = {
  margin: 0,
  padding: '12px 14px',
  borderRadius: '14px',
  background: '#ecfdf5',
  color: '#166534',
  fontWeight: 700,
  fontSize: '13px',
};

const errorStyle = {
  margin: 0,
  padding: '12px 14px',
  borderRadius: '14px',
  background: '#fef2f2',
  color: '#b91c1c',
  fontWeight: 700,
  fontSize: '13px',
};
