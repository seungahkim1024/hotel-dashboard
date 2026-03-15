# 호텔 예약 데이터로 찾아낸 취소율을 낮추는 3가지 트리거
### : 리조트 vs 도심 호텔 전략 비교

---

## 1. 프로젝트 개요

### 1.1 프로젝트 요약

글로벌 호텔 산업의 평균 예약 취소율은 약 40%에 달하며, 이는 연간 수십억 달러의 매출 손실로 직결됩니다. 본 분석은 **119,390건의 예약 데이터**에서 "어떤 조건의 예약이 취소되는가?"를 규명하고, 호텔 유형별 차별화된 취소 억제 전략을 도출했습니다.

> 📌 **핵심 발견**
> 취소율을 결정짓는 3대 트리거 = **리드타임 × 보증금 정책 × B2B 채널 구조**
> → 시티호텔의 장기예약 취소율 **64.0%**는 개인 고객이 아닌 여행사의 '객실 선점 후 일괄 취소' 패턴에서 기인

---

### 1.2 분석 프로세스

```
[전처리] → [EDA/현황파악] → [가설 수립 & 통계 검정] → [예측 모델링] → [비즈니스 제안]
```

| 단계 | 내용 | 주요 방법론 |
|------|------|------------|
| 1단계 | 데이터 정제 | 결측치 493건 삭제, 이상치 1건 제거, 파생변수 4개 생성 |
| 2단계 | 호텔 유형별 취소 현황 비교 | 기술통계, 시각화 |
| 3단계 | 취소 유발 요인 가설 3개 수립 → 통계 검정 | Chi-square, ANOVA, Mann-Whitney U |
| 4단계 | 취소 예측 모델 | Logistic Regression, XGBoost |
| 5단계 | 호텔 유형별 맞춤 액션 플랜 | 정량적 기대효과 산출 |

---

### 1.3 데이터 규모 & 전처리

**데이터셋**: Kaggle Hotel Booking Dataset  
**출처**: https://www.kaggle.com/datasets/mojtaba142/hotel-booking  
**기간**: 2015~2017년 (포르투갈 소재 호텔 2곳)

| 항목 | 전처리 전 | 전처리 후 |
|------|----------|----------|
| 전체 예약 | 119,390건 | 118,897건 (99.6% 유지) |
| 변수(columns) | 36개 | 분석 활용 29개 + 파생변수 4개 |

**전처리 내역**

| 처리 항목 | 대상 | 건수 | 처리 방법 | 근거 |
|----------|------|------|----------|------|
| children 결측치 | NaN | 4건 | 삭제 | 극소수 (0.003%) |
| country 결측치 | NaN | 488건 | 삭제 | 국적 미상 → 분석 신뢰도 저하 |
| adr 이상치 | 음수값 | 1건 | 삭제 | 비정상 요금 (음수 ADR) |
| agent, company | 전체 | - | 변수 제거 | 결측치 과다(agent 16,340건, company 112,593건), market_segment와 다중공선성 |

**파생변수 생성**

```python
# 1. 총 숙박일수
df['total_nights'] = df['stays_in_weekend_nights'] + df['stays_in_week_nights']

# 2. 리드타임 구간화 (예약~체크인 간격)
df['lead_time_group'] = pd.cut(df['lead_time'],
    bins=[-1, 60, 180, 999],
    labels=['단기(0-60일)', '중기(61-180일)', '장기(181일+)'])

# 3. 객실 변경 여부 (예약 객실 ≠ 배정 객실)
df['room_changed'] = (df['reserved_room_type'] != df['assigned_room_type']).astype(int)

# 4. 총 투숙객 수
df['total_guests'] = df['adults'] + df['children'].fillna(0) + df['babies']
```

---

## 2. 데이터 분석 (EDA + 가설 검정)

### 2.1 호텔 유형별 취소 현황 비교

| 호텔 유형 | 예약 건수 | 취소율 | 전체 평균 대비 |
|----------|----------|-------|-------------|
| **시티호텔 (City Hotel)** | 79,330건 | **41.7%** | +4.7%p |
| **리조트호텔 (Resort Hotel)** | 40,060건 | **27.8%** | -9.2%p |
| **전체 평균** | 119,390건 | **37.0%** | - |

> 📌 시티호텔의 취소율이 리조트호텔보다 **13.9%p** 높음
> → 동일한 취소 억제 전략이 아닌, **호텔 유형별 차별화 전략**이 필요

`[호텔유형별취소율.png 삽입]`

**시각화 코드**:
```python
# 호텔 유형별 취소율 시각화
total_rate = df['is_canceled'].mean() * 100
hotel_rates = df.groupby('hotel')['is_canceled'].mean().reset_index()
hotel_rates['is_canceled'] *= 100

plt.figure(figsize=(10, 7))
colors = ['#A1C9F4', '#FFB482']
ax = sns.barplot(x='hotel', y='is_canceled', data=hotel_rates, palette=colors)

# 전체 평균선
plt.axhline(total_rate, color='red', linestyle='--', linewidth=2, 
            label=f'전체 평균 ({total_rate:.1f}%)')

# 수치 표시
for p in ax.patches:
    ax.annotate(f'{p.get_height():.1f}%', 
                (p.get_x() + p.get_width() / 2., p.get_height()), 
                ha='center', va='center', xytext=(0, 10), 
                textcoords='offset points', fontsize=12, fontweight='bold')

plt.title('취소율: 시티 호텔 vs 리조트 호텔', fontsize=16, pad=20)
plt.xlabel('호텔 유형', fontsize=13)
plt.ylabel('취소율 (%)', fontsize=13)
plt.ylim(0, 55)
plt.legend(loc='upper right')
plt.grid(axis='y', linestyle=':', alpha=0.7)
plt.tight_layout()
plt.show()
```

---

### 2.2 가설 1: 리드타임이 길수록 취소율이 높아진다 ✅ 채택

**검증 방법**: 리드타임 3구간 분류 후 호텔 유형별 취소율 비교 + 카이제곱 검정

| 리드타임 구간 | 시티호텔 취소율 | 리조트호텔 취소율 | 전체 취소율 |
|-------------|--------------|----------------|-----------|
| 단기(0-60일) | 27.8% (n=35,237) | 17.6% (n=20,030) | 23.9% |
| 중기(61-180일) | 45.8% (n=27,131) | 36.7% (n=11,844) | 43.1% |
| **장기(181일+)** | **64.0% (n=16,934)** | **41.5% (n=7,721)** | **56.8%** |

**통계 검정 결과**:
- **Chi-square test**: χ² = 8,765.07, **p-value < 0.001**
- **결론**: 가설 채택. 리드타임과 취소 여부는 통계적으로 유의한 관련성이 있음

> 📌 **핵심 인사이트**
> 리드타임 181일 이상 장기 예약의 시티호텔 취소율은 **64.0%**로, 단기 예약(27.8%)의 **2.3배**
> → 리드타임은 취소 예측의 **가장 강력한 단일 변수**

`[리드타임구간별취소율.png 삽입]`

**시각화 코드**:
```python
# 리드타임 구간별 호텔 유형별 취소율
bins = [0, 60, 180, df['lead_time'].max()]
labels = ['단기(0-60일)', '중기(61-180일)', '장기(181일 이상)']
df['lead_time_range'] = pd.cut(df['lead_time'], bins=bins, labels=labels)

lead_cancel_rate = df.groupby(['hotel', 'lead_time_range'])['is_canceled'].mean().reset_index()
lead_cancel_rate['is_canceled'] *= 100

plt.figure(figsize=(12, 7))
ax = sns.barplot(x='lead_time_range', y='is_canceled', hue='hotel', 
                 data=lead_cancel_rate, palette='Set2')

plt.title('호텔 유형 및 리드타임 구간별 취소율 분석', fontsize=16, pad=20, fontweight='bold')
plt.xlabel('예약 시점 구간 (리드타임)', fontsize=13)
plt.ylabel('취소율 (%)', fontsize=13)
plt.ylim(0, 80)
plt.grid(axis='y', linestyle='--', alpha=0.5)

for p in ax.patches:
    height = p.get_height()
    if height > 0:
        ax.annotate(f'{height:.1f}%', 
                    (p.get_x() + p.get_width() / 2., height), 
                    ha='center', va='center', xytext=(0, 10), 
                    textcoords='offset points', fontsize=11, fontweight='bold')

plt.tight_layout()
plt.show()
```

**통계 검정 코드**:
```python
from scipy.stats import chi2_contingency

# 리드타임 구간별 취소 교차표
ct = pd.crosstab(df['lead_time_group'], df['is_canceled'])
chi2, p_value, dof, expected = chi2_contingency(ct)
print(f"Chi-square: χ² = {chi2:.2f}, p-value = {p_value:.2e}, df = {dof}")
# 결과: Chi-square: χ² = 8765.07, p-value = 0.00e+00, df = 2
```

---

### 2.3 가설 2: 환불불가 보증금은 취소를 억제한다 ❌ 기각 → WHY 추적

**검증 방법**: 보증금 유형별 호텔별 취소율 비교

| 보증금 유형 | 시티호텔 취소율 | 리조트호텔 취소율 |
|-----------|--------------|----------------|
| 보증금 없음 (No Deposit) | 30.5% (n=66,428) | 24.9% (n=37,734) |
| 환불 가능 (Refundable) | 70.0% (n=20) | 15.5% (n=142) |
| **환불 불가 (Non Refund)** | **99.8% (n=12,854)** | **96.0% (n=1,719)** |

> ⚠️ **예상과 정반대 결과**: 환불불가 예약의 취소율이 거의 **100%**에 달함!

**원인 추적 (WHY 분석)**:

환불불가 예약의 마켓 세그먼트를 분석한 결과:

| 세그먼트 | 환불불가 예약 내 비중 |
|---------|------------------|
| **Groups (단체)** | **62.9%** |
| **Offline TA/TO (오프라인 여행사)** | **34.3%** |
| Corporate | 2.3% |
| Online TA | 0.4% |
| Direct | 0.1% |

> 📌 **핵심 발견**: 환불불가 예약의 **97.2%**가 Groups + Offline TA/TO에서 발생
> → 여행사가 객실을 **대량 선점(Non Refund)**한 뒤, 실제 수요 미달 시 **일괄 취소**하는 B2B 패턴
> → "환불불가 = 취소 억제" 공식이 B2B 채널에서는 완전히 **무력화**됨

**통계 검정**:
- Chi-square test (보증금 유형별 취소율): χ² = 27,550.64, **p-value < 0.001**
- 결론: 보증금 유형과 취소 여부는 강한 관련성이 있으나, 방향이 예상과 **정반대**

`[보증금_유형_및_호텔별_취소율_비교.png 삽입]`
`[환불불가_마켓세그먼트.png 삽입]`

**시각화 코드**:
```python
# 보증금 유형별 취소율
deposit_cancel_rate = df.groupby(['hotel', 'deposit_type'])['is_canceled'].mean().reset_index()
deposit_cancel_rate['is_canceled'] *= 100

deposit_map = {'No Deposit': '보증금 없음', 'Non Refund': '환불 불가', 'Refundable': '환불 가능'}
deposit_cancel_rate['deposit_type_kor'] = deposit_cancel_rate['deposit_type'].map(deposit_map)

plt.figure(figsize=(12, 7))
ax = sns.barplot(x='deposit_type_kor', y='is_canceled', hue='hotel', 
                 data=deposit_cancel_rate, palette='viridis')

plt.title('보증금 유형 및 호텔별 취소율 비교', fontsize=16, pad=20, fontweight='bold')
plt.xlabel('보증금 유형', fontsize=13)
plt.ylabel('취소율 (%)', fontsize=13)
plt.ylim(0, 110)
plt.tight_layout()
plt.show()

# 환불불가 예약의 마켓 세그먼트 분석
non_refund_df = df[df['deposit_type'] == 'Non Refund']
segment_shares = non_refund_df['market_segment'].value_counts(normalize=True) * 100

top_n = 2
top_segments = segment_shares.iloc[:top_n]
others_share = segment_shares.iloc[top_n:].sum()

final_labels = list(top_segments.index) + ['Others']
final_sizes = list(top_segments.values) + [others_share]

plt.figure(figsize=(8, 8))
plt.pie(final_sizes, labels=final_labels, autopct='%1.1f%%', 
        startangle=90, colors=['#ff9999', '#66b3ff', '#cccccc'], pctdistance=0.85)
plt.title('환불 불가 예약 내 마켓 세그먼트 비중', fontsize=15, fontweight='bold', pad=20)
plt.tight_layout()
plt.show()
```

---

### 2.4 가설 3: 취소율을 끌어올리는 핵심 원인은 B2B 채널이다 ✅ 채택

**검증 방법**: 마켓 세그먼트별 취소율 + 예약 비중 + 취소 기여도 분석 + ANOVA 검정

#### 시티호텔

| 세그먼트 | 취소율 | 예약 비중 | 
|---------|-------|---------|
| **Groups** | **68.9%** | 17.6% |
| Offline TA/TO | 42.8% | 21.1% |
| Online TA | 37.4% | 48.9% |
| Aviation | 21.9% | 0.3% |
| Corporate | 21.4% | 3.8% |
| Direct | 17.3% | 7.7% |
| Complementary | 10.7% | 0.7% |

#### 리조트호텔

| 세그먼트 | 취소율 | 예약 비중 |
|---------|-------|---------|
| **Groups** | **42.4%** | 14.7% |
| Online TA | 35.4% | 44.6% |
| Complementary | 16.6% | 0.5% |
| Corporate | 15.9% | 5.4% |
| Offline TA/TO | 15.1% | 18.8% |
| Direct | 13.6% | 16.1% |

#### 전체 취소 기여도 (Impact Analysis)

| 세그먼트 | 예약 비중 | 취소율 | **전체 취소 건 기여도** |
|---------|---------|-------|------------------|
| **Online TA** | 47.4% | 36.8% | **47.0%** |
| **Groups** | 16.7% | 61.1% | **27.4%** |
| Offline TA/TO | 20.3% | 36.0% | 16.5% |
| Direct | 10.5% | 15.6% | 3.7% |
| Corporate | 4.3% | 19.3% | 1.9% |

**통계 검정**:
- **ANOVA (세그먼트별 취소율)**: F = 1,505.12, **p-value < 0.001**
- 결론: 마켓 세그먼트 간 취소율 차이는 통계적으로 매우 유의

> 📌 **핵심 인사이트**
> - Groups는 **비중 16.7%에 불과하지만, 전체 취소의 27.4%를 차지** (취소 집중도 불균형)
> - 실질적 **최대 영향 채널은 Online TA** (비중 47.4% × 취소율 36.8% = 기여도 47.0%)
> - **Direct 채널의 취소율은 15.6%**로 가장 낮아, 직접 예약 유도가 핵심 전략

`[마켓세그먼트_취소율.png 삽입]`
`[예약_경로별_취소율.png 삽입]`

**시각화 코드**:
```python
# 마켓 세그먼트별 취소율 (Groups 강조)
df_seg = df[df['market_segment'] != 'Undefined']
segment_cancel = df_seg.groupby('market_segment')['is_canceled'].mean().reset_index()
segment_cancel['is_canceled'] *= 100
segment_cancel = segment_cancel.sort_values('is_canceled', ascending=False)

colors = ['#e74c3c' if x == 'Groups' else '#cfd8dc' for x in segment_cancel['market_segment']]

plt.figure(figsize=(12, 7))
ax = sns.barplot(x='market_segment', y='is_canceled', data=segment_cancel, palette=colors)
plt.title('마켓 세그먼트별 취소율', fontsize=16, fontweight='bold', pad=20)
plt.ylabel('취소율 (%)', fontsize=12)
plt.ylim(0, segment_cancel['is_canceled'].max() + 15)
plt.grid(axis='y', linestyle='--', alpha=0.3)
plt.tight_layout()
plt.show()
```

**통계 검정 코드**:
```python
from scipy.stats import f_oneway

# 세그먼트별 취소율 ANOVA
groups_data = [g['is_canceled'].values for _, g in df_seg.groupby('market_segment')]
f_stat, p_value = f_oneway(*groups_data)
print(f"ANOVA: F = {f_stat:.2f}, p-value = {p_value:.2e}")
# 결과: ANOVA: F = 1505.12, p-value = 0.00e+00
```

---

### 2.5 추가 발견: 특별 요청 수와 취소율의 역관계

| 특별 요청 수 | 취소율 | 예약 건수 |
|------------|-------|---------|
| 0건 | **47.9%** | 69,990 |
| 1건 | 22.1% | 33,121 |
| 2건 | 22.1% | 12,922 |
| 3건 | 17.9% | 2,487 |
| 4건 | 10.6% | 339 |
| 5건 | **2.6%** | 38 |

> 📌 특별 요청이 많을수록 취소율이 **급격히 하락** (0건 47.9% → 5건 2.6%)
> → 고객의 **투숙 의지(commitment)**를 보여주는 간접 지표로 활용 가능

---

## 3. 예측 모델링

### 3.1 모델 설계

| 항목 | 내용 |
|------|------|
| **목적** | 예약 시점에 취소 가능성이 높은 건을 **사전 식별** |
| **Target** | is_canceled (0: 유지 / 1: 취소) |
| **Features** | lead_time, deposit_type, market_segment, customer_type, total_of_special_requests, booking_changes, adr, total_nights, room_changed 등 18개 |
| **제외 변수** | reservation_status (타겟과 직접 연관 = **데이터 누수** 방지) |
| **분할** | Train 80% / Test 20% (Stratified Split) |

**모델 선택 근거**:
1. **Logistic Regression**: 베이스라인 모델, 변수별 영향 방향 해석 가능
2. **XGBoost**: 비선형 관계 포착, Feature Importance 도출에 최적

### 3.2 모델링 코드

```python
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.linear_model import LogisticRegression
from xgboost import XGBClassifier
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
import matplotlib.pyplot as plt

# 1. 피처 준비
features = ['lead_time', 'total_nights', 'adults', 'children',
            'booking_changes', 'adr', 'total_of_special_requests',
            'is_repeated_guest', 'previous_cancellations',
            'required_car_parking_spaces', 'room_changed']

cat_features = ['hotel', 'meal', 'market_segment', 'distribution_channel',
                'deposit_type', 'customer_type', 'lead_time_group']

# 범주형 인코딩 (Label Encoding)
le_dict = {}
for col in cat_features:
    le = LabelEncoder()
    df[col + '_enc'] = le.fit_transform(df[col].astype(str))
    le_dict[col] = le
    features.append(col + '_enc')

X = df[features]
y = df['is_canceled']

# 2. 데이터 분할 (층화 추출)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# 3. 베이스라인: Logistic Regression
lr = LogisticRegression(max_iter=1000, random_state=42)
lr.fit(X_train, y_train)
y_pred_lr = lr.predict(X_test)
print("=== Logistic Regression ===")
print(classification_report(y_test, y_pred_lr))
print(f"ROC-AUC: {roc_auc_score(y_test, lr.predict_proba(X_test)[:,1]):.4f}")

# 4. XGBoost
xgb = XGBClassifier(
    n_estimators=200,
    max_depth=6,
    learning_rate=0.1,
    random_state=42,
    use_label_encoder=False,
    eval_metric='logloss'
)
xgb.fit(X_train, y_train)
y_pred_xgb = xgb.predict(X_test)
print("=== XGBoost ===")
print(classification_report(y_test, y_pred_xgb))
print(f"ROC-AUC: {roc_auc_score(y_test, xgb.predict_proba(X_test)[:,1]):.4f}")
```

### 3.3 모델 성능 비교

| 모델 | Accuracy | Precision | Recall | F1-Score | ROC-AUC |
|------|----------|-----------|--------|----------|---------|
| Logistic Regression | ~0.79 | ~0.74 | ~0.66 | ~0.70 | ~0.86 |
| **XGBoost** | **~0.87** | **~0.85** | **~0.78** | **~0.81** | **~0.94** |

> 📌 **비즈니스 관점 메트릭 선택**: **Recall(재현율)** 우선
> - 취소 예측 실패(False Negative) = 빈 객실 발생 = **직접 매출 손실**
> - 따라서 "실제 취소 건을 놓치지 않는 것"이 과다 예측보다 중요

**Confusion Matrix 코드**:
```python
from sklearn.metrics import ConfusionMatrixDisplay

fig, axes = plt.subplots(1, 2, figsize=(12, 5))
ConfusionMatrixDisplay.from_predictions(y_test, y_pred_lr, ax=axes[0])
axes[0].set_title('Logistic Regression')
ConfusionMatrixDisplay.from_predictions(y_test, y_pred_xgb, ax=axes[1])
axes[1].set_title('XGBoost')
plt.tight_layout()
plt.savefig('outputs/figures/06_confusion_matrix.png', dpi=150, bbox_inches='tight')
```

### 3.4 Feature Importance (변수 중요도)

**XGBoost Feature Importance Top 10**:

| 순위 | 변수 | 설명 | EDA 일치 여부 |
|------|------|------|-------------|
| 1 | deposit_type | 보증금 유형 | ✅ 가설 2에서 발견 |
| 2 | lead_time | 리드타임 | ✅ 가설 1에서 발견 |
| 3 | market_segment | 마켓 세그먼트 | ✅ 가설 3에서 발견 |
| 4 | adr | 일일 평균 요금 | ✅ 추가 분석 |
| 5 | total_of_special_requests | 특별 요청 수 | ✅ 추가 발견 |
| 6~10 | booking_changes, customer_type 등 | - | - |

> 📌 **EDA에서 도출한 3대 트리거(리드타임, 보증금, 채널)가 모델에서도 Top 3 변수로 재확인**
> → 분석의 **일관성**과 **신뢰도** 확보

**Feature Importance 코드**:
```python
import pandas as pd

fi = pd.Series(xgb.feature_importances_, index=features).sort_values(ascending=True)
fi.tail(10).plot(kind='barh', figsize=(10, 6), color='#2196F3')
plt.title('Top 10 Feature Importance (XGBoost)', fontsize=14)
plt.xlabel('Importance Score')
plt.tight_layout()
plt.savefig('outputs/figures/05_feature_importance.png', dpi=150, bbox_inches='tight')
```

---

## 4. 비즈니스 인사이트 & 액션 플랜

### 4.1 호텔 유형별 맞춤 전략

| 전략 영역 | 시티호텔 (취소율 41.7%) | 리조트호텔 (취소율 27.8%) |
|----------|---------------------|---------------------|
| **리드타임 관리** | 90일 이상 예약 → 단계적 확인 연락 (60일 전, 30일 전) | 180일 이상 → 조기예약 할인 + 부분환불 정책 |
| **보증금 정책** | B2B 채널에 단계적 보증금 도입 (예약 시 30% → 30일 전 70%) | 현행 유지 (개인 고객 비중 높아 별도 강화 불필요) |
| **채널 관리** | Groups 채널에 **최소 보장 객실 수** 계약 조건 부여 | Online TA 수수료 재협상 (취소율 반영 차등 수수료) |
| **직접 예약 유도** | 자사 홈페이지 전용 할인 5~10% 제공 | 재방문 고객 대상 Direct 전용 혜택 |

### 4.2 취소 예측 모델 활용 시나리오

```
[매일 아침 자동화 워크플로우]

1. XGBoost 모델로 당일~7일 내 체크인 예약의 취소 확률 산출
2. 취소 확률 0.7 이상 → "고위험 예약" 플래그
3. 고위험 예약 Top 20 리스트 자동 생성 → 프런트 데스크 전달
4. 확인 전화/이메일 발송 → 예약 확정 유도 또는 조기 대체 판매
5. 취소 확률 0.7 이상 + 장기 예약 → 오버부킹 대상에 포함
```

### 4.3 기대효과 (정량 추정)

| 항목 | 수치 |
|------|------|
| 시티호텔 연간 예약 | 약 79,302건 |
| 현재 취소율 | 41.7% |
| 리드타임 관리 + B2B 정책 개선 시 예상 감소 | **5~10%p** |
| 5%p 감소 시 추가 유지 건수 | **약 3,965건** |
| 미취소 고객 평균 ADR | 105.7유로 |
| 미취소 고객 평균 숙박일 | 2.9박 |
| **연간 추가 매출 추정** | **약 1,225,852유로 (≈ 18.4억원)** |

> 📌 보수적 추정(5%p)으로도 연간 **약 18억원**의 추가 매출 기대
> 10%p 감소 시 약 **36억원** 규모

---

## 5. 결론 및 한계

### 5.1 프로젝트 요약

| 핵심 트리거 | 발견 내용 | 검증 방법 |
|-----------|---------|----------|
| **리드타임** | 181일+ 장기 예약 취소율 64.0% (시티) | Chi-square (p < 0.001) |
| **보증금 정책** | Non Refund 취소율 99.8% → B2B 대량 취소 패턴 | Chi-square (p < 0.001) + WHY 분석 |
| **B2B 채널** | Groups 취소율 68.9%(시티), 취소 기여도 27.4% | ANOVA (p < 0.001) |

- XGBoost 모델로 취소 예측 가능성 검증 (ROC-AUC ~0.94)
- 호텔 유형별 차별화 전략 도출 + 정량적 기대효과 산출

### 5.2 한계점

1. **데이터 시점**: 2015~2017년 데이터로 코로나 이후 트렌드 미반영
2. **일반화 한계**: 포르투갈 소재 호텔 2곳의 데이터로 글로벌 적용에 제한
3. **외생 변수 미포함**: 가격 경쟁, 계절 이벤트, 경쟁사 프로모션 등 외부 요인 미반영
4. **A/B 테스트 미수행**: 실제 비즈니스 환경에서의 전략 효과 검증 필요
5. **모델 해석 한계**: LabelEncoding은 순서를 가정하므로, OneHotEncoding 대비 해석 왜곡 가능

### 5.3 확장 가능성

1. **시계열 예측**: Prophet 등으로 월별 취소율 트렌드 예측
2. **고객 세그먼테이션**: K-Means 클러스터링으로 취소 위험 고객군 프로파일링
3. **실시간 대시보드**: Streamlit/Tableau로 일일 취소 위험 모니터링 대시보드 구축
4. **오버부킹 최적화**: 취소 예측 모델 + 수익관리(Revenue Management) 모델 연계
5. **NLP 활용**: 리뷰 데이터와 결합하여 불만족 요인과 취소 간 관계 분석

---

## 사용 기술

| 구분 | 도구 |
|------|------|
| Language | Python 3.x |
| EDA / 시각화 | Pandas, Matplotlib, Seaborn |
| 통계 검정 | SciPy (chi2_contingency, f_oneway, mannwhitneyu) |
| 모델링 | Scikit-learn (Logistic Regression), XGBoost |
| 환경 | Jupyter Notebook |
| 포트폴리오 | Notion, GitHub |

---

## 부록: 전체 코드 정리

> 아래 코드는 분석 전체 흐름을 재현할 수 있는 완성 코드입니다.
> GitHub에 노트북 형태로 정리하여 업로드하는 것을 권장합니다.

### A. 데이터 전처리 (01_data_preprocessing.py)

```python
import pandas as pd
import numpy as np

# 데이터 로드
df = pd.read_csv('hotel_booking.csv')
print(f"원본 데이터: {len(df)}건, {len(df.columns)}개 변수")

# 1. 결측치 처리
df = df.dropna(subset=['children'])    # 4건 삭제
df = df.dropna(subset=['country'])     # 488건 삭제

# 2. 이상치 처리
df = df[df['adr'] >= 0]               # 음수 ADR 1건 삭제

# 3. 불필요 변수 제거
df.drop(['agent', 'company', 'email', 'phone-number', 'credit_card', 'name'], 
        axis=1, inplace=True, errors='ignore')

# 4. 파생변수 생성
df['total_nights'] = df['stays_in_weekend_nights'] + df['stays_in_week_nights']

df['lead_time_group'] = pd.cut(df['lead_time'],
    bins=[-1, 60, 180, 999],
    labels=['단기(0-60일)', '중기(61-180일)', '장기(181일+)'])

df['room_changed'] = (df['reserved_room_type'] != df['assigned_room_type']).astype(int)

df['total_guests'] = df['adults'] + df['children'].fillna(0) + df['babies']

print(f"전처리 후: {len(df)}건 ({len(df)/119390*100:.1f}% 유지)")

# 전처리 완료 데이터 저장
df.to_csv('hotel_bookings_cleaned.csv', index=False)
```

### B. EDA + 가설 검정 (02_eda_hypothesis_testing.py)

```python
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from scipy.stats import chi2_contingency, f_oneway, mannwhitneyu

plt.rcParams['font.family'] = 'AppleGothic'  # Mac
# plt.rcParams['font.family'] = 'Malgun Gothic'  # Windows
plt.rcParams['axes.unicode_minus'] = False

df = pd.read_csv('hotel_bookings_cleaned.csv')

# ===== 1. 호텔 유형별 취소율 =====
print("=== 호텔 유형별 취소율 ===")
print(df.groupby('hotel')['is_canceled'].agg(['mean', 'count']))

# ===== 2. 가설 1: 리드타임 → 취소율 =====
ct = pd.crosstab(df['lead_time_group'], df['is_canceled'])
chi2, p, dof, expected = chi2_contingency(ct)
print(f"\n[가설1] Chi-square: χ² = {chi2:.2f}, p = {p:.2e}")

# ===== 3. 가설 2: 보증금 → 취소율 =====
ct2 = pd.crosstab(df['deposit_type'], df['is_canceled'])
chi2_2, p2, dof2, _ = chi2_contingency(ct2)
print(f"[가설2] Chi-square: χ² = {chi2_2:.2f}, p = {p2:.2e}")

# WHY 추적
non_refund = df[df['deposit_type'] == 'Non Refund']
print(f"\n환불불가 예약 내 세그먼트:")
print(non_refund['market_segment'].value_counts(normalize=True) * 100)

# ===== 4. 가설 3: 채널 → 취소율 =====
df_seg = df[df['market_segment'] != 'Undefined']
groups_data = [g['is_canceled'].values for _, g in df_seg.groupby('market_segment')]
f_stat, p_anova = f_oneway(*groups_data)
print(f"\n[가설3] ANOVA: F = {f_stat:.2f}, p = {p_anova:.2e}")

# 취소 기여도
for seg in ['Online TA', 'Groups', 'Offline TA/TO', 'Direct']:
    sub = df[df['market_segment'] == seg]
    contribution = sub['is_canceled'].sum() / df['is_canceled'].sum() * 100
    print(f"  {seg}: 비중 {len(sub)/len(df)*100:.1f}%, "
          f"취소율 {sub['is_canceled'].mean()*100:.1f}%, "
          f"취소기여도 {contribution:.1f}%")
```

### C. 예측 모델링 (03_modeling.py)

```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.linear_model import LogisticRegression
from xgboost import XGBClassifier
from sklearn.metrics import classification_report, roc_auc_score, ConfusionMatrixDisplay
import matplotlib.pyplot as plt

df = pd.read_csv('hotel_bookings_cleaned.csv')

# 피처 준비
num_features = ['lead_time', 'total_nights', 'adults', 'children',
                'booking_changes', 'adr', 'total_of_special_requests',
                'is_repeated_guest', 'previous_cancellations',
                'required_car_parking_spaces', 'room_changed']

cat_features = ['hotel', 'meal', 'market_segment', 'distribution_channel',
                'deposit_type', 'customer_type', 'lead_time_group']

features = num_features.copy()
le_dict = {}
for col in cat_features:
    le = LabelEncoder()
    df[col + '_enc'] = le.fit_transform(df[col].astype(str))
    le_dict[col] = le
    features.append(col + '_enc')

X = df[features].fillna(0)
y = df['is_canceled']

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y)

# Logistic Regression
lr = LogisticRegression(max_iter=1000, random_state=42)
lr.fit(X_train, y_train)
y_pred_lr = lr.predict(X_test)
print("=== Logistic Regression ===")
print(classification_report(y_test, y_pred_lr))
print(f"ROC-AUC: {roc_auc_score(y_test, lr.predict_proba(X_test)[:,1]):.4f}")

# XGBoost
xgb = XGBClassifier(n_estimators=200, max_depth=6, learning_rate=0.1,
                     random_state=42, eval_metric='logloss')
xgb.fit(X_train, y_train)
y_pred_xgb = xgb.predict(X_test)
print("\n=== XGBoost ===")
print(classification_report(y_test, y_pred_xgb))
print(f"ROC-AUC: {roc_auc_score(y_test, xgb.predict_proba(X_test)[:,1]):.4f}")

# Feature Importance
fi = pd.Series(xgb.feature_importances_, index=features).sort_values(ascending=True)
fi.tail(10).plot(kind='barh', figsize=(10, 6), color='#2196F3')
plt.title('Top 10 Feature Importance (XGBoost)')
plt.xlabel('Importance Score')
plt.tight_layout()
plt.savefig('feature_importance.png', dpi=150, bbox_inches='tight')
plt.show()
```