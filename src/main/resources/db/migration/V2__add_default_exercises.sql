ALTER TABLE exercises ALTER COLUMN user_id DROP NOT NULL;

INSERT INTO exercises (user_id, name, muscle_group) VALUES
    -- Peito
    (NULL, 'Supino reto com barra', 'CHEST'),
    (NULL, 'Supino reto com halteres', 'CHEST'),
    (NULL, 'Supino inclinado com halteres', 'CHEST'),
    (NULL, 'Crucifixo na máquina (Peck Deck)', 'CHEST'),
    (NULL, 'Crossover na polia', 'CHEST'),
    (NULL, 'Flexão de braço', 'CHEST'),

    -- Costas
    (NULL, 'Puxada frontal (Pulley)', 'BACK'),
    (NULL, 'Remada curvada com barra', 'BACK'),
    (NULL, 'Remada baixa no triângulo', 'BACK'),
    (NULL, 'Remada unilateral com halter (Serrote)', 'BACK'),
    (NULL, 'Barra fixa', 'BACK'),
    (NULL, 'Levantamento terra', 'BACK'),

    -- Ombros
    (NULL, 'Desenvolvimento com halteres', 'SHOULDERS'),
    (NULL, 'Desenvolvimento militar com barra', 'SHOULDERS'),
    (NULL, 'Elevação lateral com halteres', 'SHOULDERS'),
    (NULL, 'Elevação frontal', 'SHOULDERS'),
    (NULL, 'Crucifixo inverso', 'SHOULDERS'),

    -- Bíceps
    (NULL, 'Rosca direta com barra', 'BICEPS'),
    (NULL, 'Rosca alternada com halteres', 'BICEPS'),
    (NULL, 'Rosca martelo', 'BICEPS'),
    (NULL, 'Rosca Scott', 'BICEPS'),

    -- Tríceps
    (NULL, 'Tríceps pulley (corda)', 'TRICEPS'),
    (NULL, 'Tríceps testa', 'TRICEPS'),
    (NULL, 'Tríceps francês', 'TRICEPS'),
    (NULL, 'Paralelas (Mergulho)', 'TRICEPS'),

    -- Quadríceps
    (NULL, 'Agachamento livre', 'QUADRICEPS'),
    (NULL, 'Leg press 45°', 'QUADRICEPS'),
    (NULL, 'Cadeira extensora', 'QUADRICEPS'),
    (NULL, 'Afundo (Passada)', 'QUADRICEPS'),
    (NULL, 'Agachamento búlgaro', 'QUADRICEPS'),

    -- Posterior
    (NULL, 'Mesa flexora', 'HAMSTRINGS'),
    (NULL, 'Cadeira flexora', 'HAMSTRINGS'),
    (NULL, 'Stiff', 'HAMSTRINGS'),

    -- Glúteos
    (NULL, 'Elevação pélvica', 'GLUTES'),
    (NULL, 'Cadeira abdutora', 'GLUTES'),

    -- Panturrilha
    (NULL, 'Panturrilha em pé', 'CALVES'),
    (NULL, 'Panturrilha sentado', 'CALVES'),

    -- Abdômen
    (NULL, 'Abdominal supra', 'ABS'),
    (NULL, 'Prancha isométrica', 'ABS'),
    (NULL, 'Elevação de pernas', 'ABS');
