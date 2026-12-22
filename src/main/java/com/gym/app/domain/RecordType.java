package com.gym.app.domain;

public enum RecordType {
    /** Maior carga já levantada no exercício (considerando todo o histórico). */
    MAX_WEIGHT,
    /** Carga maior que a utilizada na última sessão em que o exercício foi feito. */
    LOAD_INCREASE
}
