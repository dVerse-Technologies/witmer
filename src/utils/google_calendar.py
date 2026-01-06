"""Google Calendar integration utilities."""
import os
import json
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from src.config.config import Config

class GoogleCalendarService:
    """Service for Google Calendar integration."""
    
    def __init__(self):
        self.client_id = Config.GOOGLE_CLIENT_ID
        self.client_secret = Config.GOOGLE_CLIENT_SECRET
        self.redirect_uri = Config.GOOGLE_REDIRECT_URI
        self.scopes = Config.GOOGLE_SCOPES
        
        # Validate configuration
        if not self.client_id or not self.client_secret:
            raise ValueError("Google Calendar credentials not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env file")
        
    def get_authorization_url(self, state: Optional[str] = None) -> str:
        """
        Get Google OAuth authorization URL.
        
        Args:
            state: Optional state parameter for OAuth flow
            
        Returns:
            Authorization URL
        """
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [self.redirect_uri]
                }
            },
            scopes=self.scopes,
            redirect_uri=self.redirect_uri
        )
        
        if state:
            flow.state = state
            
        authorization_url, _ = flow.authorization_url(
            access_type='offline',
            include_granted_scopes='true',
            prompt='consent'
        )
        
        return authorization_url
    
    def exchange_code_for_token(self, code: str) -> Dict[str, Any]:
        """
        Exchange authorization code for access token.
        
        Args:
            code: Authorization code from OAuth callback
            
        Returns:
            Dictionary with credentials
        """
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [self.redirect_uri]
                }
            },
            scopes=self.scopes,
            redirect_uri=self.redirect_uri
        )
        
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        return {
            "token": credentials.token,
            "refresh_token": credentials.refresh_token,
            "token_uri": credentials.token_uri,
            "client_id": credentials.client_id,
            "client_secret": credentials.client_secret,
            "scopes": credentials.scopes
        }
    
    def get_credentials_from_dict(self, creds_dict: Dict[str, Any]) -> Credentials:
        """
        Create Credentials object from dictionary.
        
        Args:
            creds_dict: Dictionary with credential information
            
        Returns:
            Credentials object
        """
        return Credentials(
            token=creds_dict.get("token"),
            refresh_token=creds_dict.get("refresh_token"),
            token_uri=creds_dict.get("token_uri", "https://oauth2.googleapis.com/token"),
            client_id=creds_dict.get("client_id"),
            client_secret=creds_dict.get("client_secret"),
            scopes=creds_dict.get("scopes", self.scopes)
        )
    
    def refresh_credentials(self, creds_dict: Dict[str, Any]) -> Dict[str, Any]:
        """
        Refresh expired credentials.
        
        Args:
            creds_dict: Dictionary with credential information
            
        Returns:
            Updated credentials dictionary
        """
        credentials = self.get_credentials_from_dict(creds_dict)
        
        if credentials.expired and credentials.refresh_token:
            credentials.refresh(Request())
        
        return {
            "token": credentials.token,
            "refresh_token": credentials.refresh_token or creds_dict.get("refresh_token"),
            "token_uri": credentials.token_uri,
            "client_id": credentials.client_id,
            "client_secret": credentials.client_secret,
            "scopes": credentials.scopes
        }
    
    def create_calendar_event(
        self,
        credentials_dict: Dict[str, Any],
        title: str,
        description: str,
        start_time: str,
        end_time: str,
        recurrence: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Create a calendar event in Google Calendar.
        
        Args:
            credentials_dict: User's Google credentials
            title: Event title
            description: Event description
            start_time: Start time (ISO format)
            end_time: End time (ISO format)
            recurrence: Optional recurrence rule (e.g., "RRULE:FREQ=WEEKLY;BYDAY=MO")
            
        Returns:
            Created event dictionary with Google Calendar ID
        """
        try:
            credentials = self.get_credentials_from_dict(credentials_dict)
            
            # Refresh if expired
            if credentials.expired and credentials.refresh_token:
                credentials.refresh(Request())
            
            service = build('calendar', 'v3', credentials=credentials)
            
            event = {
                'summary': title,
                'description': description,
                'start': {
                    'dateTime': start_time,
                    'timeZone': 'UTC',
                },
                'end': {
                    'dateTime': end_time,
                    'timeZone': 'UTC',
                },
            }
            
            if recurrence:
                event['recurrence'] = [recurrence]
            
            created_event = service.events().insert(calendarId='primary', body=event).execute()
            
            return {
                'id': created_event.get('id'),
                'htmlLink': created_event.get('htmlLink'),
                'summary': created_event.get('summary'),
                'start': created_event.get('start'),
                'end': created_event.get('end')
            }
            
        except HttpError as error:
            raise Exception(f"Error creating calendar event: {error}")
        except Exception as e:
            raise Exception(f"Unexpected error: {str(e)}")

