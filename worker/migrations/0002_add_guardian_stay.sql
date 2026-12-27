-- 保護者が会場にずっといるか（all: ずっといる、part: いない時間がある）
ALTER TABLE applications ADD COLUMN guardian_stay TEXT CHECK (guardian_stay IN ('all', 'part'));
