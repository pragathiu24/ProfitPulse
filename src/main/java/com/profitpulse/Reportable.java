package com.profitpulse;

import java.util.Map;

// INTERFACE: a promise that any class implementing it can give a summary.
public interface Reportable {
    Map<String, Object> getSummary();
}