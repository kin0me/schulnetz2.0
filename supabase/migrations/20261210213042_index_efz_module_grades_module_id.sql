-- Covering index for the efz_module_grades.module_id foreign key
-- (grades are grouped/filtered by module and cascade-deleted with it).
CREATE INDEX IF NOT EXISTS idx_efz_module_grades_module_id ON public.efz_module_grades (module_id);
