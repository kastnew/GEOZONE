import React, { useState } from 'react';
import { BookOpen, Pin, Zap } from 'lucide-react';
import { CITIES, TAGS, formatVND } from '../../data/mockData';

const AI_MODES = [
  {
    id: 'rag',
    label: 'AI + Cẩm nang RAG',
    desc: 'DeepSeek kết hợp cẩm nang bản địa (mẹo ăn uống, giờ đẹp, trang phục).',
    Icon: BookOpen
  },
  {
    id: 'fast',
    label: 'Thuật toán thuần',
    desc: 'Không gọi LLM, trả kết quả tối ưu lộ trình tức thì.',
    Icon: Zap
  }
];

export default function PlannerSidebar({
  selectedCity = 'hue',
  onCityChange = () => {},
  startDate = '',
  onStartDateChange = () => {},
  endDate = '',
  onEndDateChange = () => {},
  daysCount = 2,
  onDaysChange = () => {},
  budget = 1000000,
  onBudgetChange = () => {},
  selectedPreferences = [],
  onTogglePreference = () => {},
  onClearPreferences = () => {},
  aiMode = 'rag',
  onAiModeChange = () => {},
  onSubmit = () => {},
  isLoading = false,
  pinnedCount = 0
}) {
  const [validationError, setValidationError] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const submitPlanner = () => {
    if (daysCount < 1 || budget < 100000) {
      setValidationError('Vui lòng chọn số ngày và ngân sách hợp lệ.');
      setIsShaking(true);
      window.setTimeout(() => setIsShaking(false), 320);
      return;
    }
    setValidationError('');
    onSubmit();
  };

  return (
    <aside className={`pform ${isShaking ? 'is-shaking' : ''}`}>
      <h2>Thiết lập chuyến đi</h2>

      <label>
        Điểm đến
        <select
          id="pCity"
          value={selectedCity}
          onChange={(e) => onCityChange(e.target.value)}
        >
          {Object.entries(CITIES).map(([key, config]) => (
            <option key={key} value={key}>
              {config.name}
            </option>
          ))}
        </select>
      </label>

      <div className="gz-quick-presets" aria-label="Thiết lập nhanh">
        <div>
          <span className="gz-preset-label">Ngân sách nhanh</span>
          <div className="gz-preset-list">
            {[1500000, 3000000, 5000000].map((value) => (
              <button
                type="button"
                key={value}
                className={budget === value ? 'is-active' : ''}
                aria-pressed={budget === value}
                onClick={() => onBudgetChange(value)}
              >
                {formatVND(value)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="gz-preset-label">Thời lượng nhanh</span>
          <div className="gz-preset-list">
            {[2, 3, 4].map((value) => (
              <button
                type="button"
                key={value}
                className={daysCount === value ? 'is-active' : ''}
                aria-pressed={daysCount === value}
                onClick={() => onDaysChange(value)}
              >
                {value} ngày
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <label>
          Ngày bắt đầu
          <input
            type="date"
            id="pStartDate"
            value={startDate}
            onChange={(e) => onStartDateChange(e.target.value)}
            style={{
              padding: '8px 10px',
              border: '1px solid var(--line)',
              borderRadius: '8px',
              background: '#fff',
              fontSize: '13px'
            }}
          />
        </label>
        <label>
          Ngày kết thúc
          <input
            type="date"
            id="pEndDate"
            value={endDate}
            min={startDate}
            onChange={(e) => onEndDateChange(e.target.value)}
            style={{
              padding: '8px 10px',
              border: '1px solid var(--line)',
              borderRadius: '8px',
              background: '#fff',
              fontSize: '13px'
            }}
          />
        </label>
      </div>

      <label>
        Số ngày ({daysCount} ngày)
        <select
          id="pDays"
          value={daysCount}
          onChange={(e) => onDaysChange(parseInt(e.target.value, 10))}
        >
          <option value="1">1 ngày</option>
          <option value="2">2 ngày</option>
          <option value="3">3 ngày</option>
          <option value="4">4 ngày</option>
          <option value="5">5 ngày</option>
          <option value="6">6 ngày</option>
          <option value="7">7 ngày</option>
        </select>
      </label>

      <label>
        Ngân sách vé tham quan: <b id="pBudgetV">{formatVND(budget)}</b>
        <input
          type="range"
          id="pBudget"
          min="100000"
          max="5000000"
          step="50000"
          value={budget}
          onChange={(e) => onBudgetChange(parseInt(e.target.value, 10))}
        />
      </label>

      <div style={{ display: 'grid', gap: '8px' }}>
        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--gz-color-ink-muted)' }}>
          Sở thích hoạt động
        </span>
        <div className="chips" id="pTags" role="group" aria-label="Sở thích">
          {Object.entries(TAGS).map(([key, label]) => {
            const isPressed = selectedPreferences.includes(key);
            return (
              <button
                key={key}
                type="button"
                data-t={key}
                aria-pressed={isPressed}
                onClick={() => onTogglePreference(key)}
              >
                {label}
              </button>
            );
          })}
        </div>
        {selectedPreferences.length > 0 && (
          <button type="button" className="gz-clear-tags" onClick={onClearPreferences}>
            Bỏ chọn tất cả
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gap: '8px' }}>
        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--gz-color-ink-muted)' }}>
          Chế độ diễn đạt AI
        </span>
        <div className="gz-ai-mode-group" role="radiogroup" aria-label="Chế độ diễn đạt AI">
          {AI_MODES.map(({ id, label, desc, Icon }) => {
            const active = aiMode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`gz-ai-mode-btn ${active ? 'is-active' : ''}`}
                onClick={() => onAiModeChange(id)}
              >
                <span className="gz-ai-mode-head">
                  <Icon size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </span>
                <small>{desc}</small>
              </button>
            );
          })}
        </div>
      </div>

      {pinnedCount > 0 && (
        <div
          style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1d4ed8',
            borderRadius: '10px',
            padding: '10px 12px',
            fontSize: '12.5px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Pin size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>Đang ưu tiên <b>{pinnedCount} địa điểm</b> bạn đã chọn trong Chuyến đi</span>
        </div>
      )}

      <button
        type="button"
        id="pGo"
        className="go"
        disabled={isLoading}
        onClick={submitPlanner}
      >
        {isLoading
          ? (aiMode === 'rag' ? 'Đang lập lịch & tra cẩm nang…' : 'Đang tối ưu lịch trình…')
          : 'Tạo lịch trình'}
      </button>
      {validationError && <p className="gz-inline-error" role="alert">{validationError}</p>}
    </aside>
  );
}
