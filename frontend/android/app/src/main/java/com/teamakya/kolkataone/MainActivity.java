package com.teamakya.kolkataone;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(KolkataOneUpdaterPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
