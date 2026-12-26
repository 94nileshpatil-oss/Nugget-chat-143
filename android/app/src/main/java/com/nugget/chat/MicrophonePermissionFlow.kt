package com.nugget.chat

import android.Manifest
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import com.google.accompanist.permissions.ExperimentalPermissionsApi
import com.google.accompanist.permissions.isGranted
import com.google.accompanist.permissions.rememberPermissionState
import com.google.accompanist.permissions.shouldShowRationale

/**
 * Microphone permission request flow using Google's Accompanist Permissions library.
 * Allows users to authenticate microphone access before speaking in voice chat rooms.
 */
@OptIn(ExperimentalPermissionsApi::class)
@Composable
fun MicrophonePermissionFlow(
    onPermissionGranted: () -> Unit,
    onDismissRequest: () -> Unit = {}
) {
    val micPermissionState = rememberPermissionState(
        permission = Manifest.permission.RECORD_AUDIO
    )

    when {
        // Permission is already granted -> proceed immediately to audio voice chat
        micPermissionState.status.isGranted -> {
            LaunchedEffect(Unit) {
                onPermissionGranted()
            }
        }

        // Show rationale dialog if permission was previously dismissed
        micPermissionState.status.shouldShowRationale -> {
            AlertDialog(
                onDismissRequest = onDismissRequest,
                title = { Text(text = "Microphone Permission Required") },
                text = {
                    Text(
                        text = "Nugget Chat needs access to your microphone so other members can hear you speak in live 8-seat audio rooms."
                    )
                },
                confirmButton = {
                    Button(onClick = { micPermissionState.launchPermissionRequest() }) {
                        Text(text = "Grant Permission")
                    }
                },
                dismissButton = {
                    TextButton(onClick = onDismissRequest) {
                        Text(text = "Cancel")
                    }
                }
            )
        }

        // Initial request prompt
        else -> {
            LaunchedEffect(Unit) {
                micPermissionState.launchPermissionRequest()
            }
        }
    }
}
