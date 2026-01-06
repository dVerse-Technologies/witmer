"""Excel file reader for chatbot configuration data."""
import os
from typing import List, Dict, Any
import pandas as pd

class ExcelReader:
    """Reads data from Excel file for chatbot configuration."""
    
    def __init__(self, excel_file_path: str):
        """
        Initialize Excel reader.
        
        Args:
            excel_file_path: Path to the Excel file
        """
        self.excel_file_path = excel_file_path
        if not os.path.exists(excel_file_path):
            print(f"Warning: Excel file not found at {excel_file_path}")
            print("Using mock data for development")
    
    def _read_sheet(self, sheet_name: str) -> pd.DataFrame:
        """
        Read a sheet from the Excel file.
        
        Args:
            sheet_name: Name of the sheet to read
        
        Returns:
            DataFrame with the sheet data
        """
        try:
            if os.path.exists(self.excel_file_path):
                df = pd.read_excel(self.excel_file_path, sheet_name=sheet_name)
                return df
            else:
                return pd.DataFrame()
        except Exception as e:
            print(f"Error reading sheet '{sheet_name}' from Excel: {e}")
            return pd.DataFrame()
    
    def get_implementation_guide(self) -> List[Dict[str, Any]]:
        """
        Read Implementation Guide sheet.
        
        Returns:
            List of dictionaries with implementation guide data
        """
        df = self._read_sheet('Implementation Guide')
        if df.empty:
            return self._get_mock_implementation_guide()
        
        # Convert DataFrame to list of dictionaries
        result = df.to_dict('records')
        # Convert NaN to empty strings
        for record in result:
            for key, value in record.items():
                if pd.isna(value):
                    record[key] = ""
        
        return result
    
    def get_use_cases(self) -> List[Dict[str, Any]]:
        """
        Read Use Cases sheet.
        
        Returns:
            List of dictionaries with use case data
        """
        df = self._read_sheet('Use Cases')
        if df.empty:
            return self._get_mock_use_cases()
        
        # Convert DataFrame to list of dictionaries
        result = df.to_dict('records')
        # Convert NaN to empty strings
        for record in result:
            for key, value in record.items():
                if pd.isna(value):
                    record[key] = ""
        
        return result
    
    def get_intents_and_responses(self) -> List[Dict[str, Any]]:
        """
        Read Intents & Responses sheet.
        
        The sheet structure:
        - First row (header row) contains: intent_id, patterns, response_1, response_2, response_3, response_4, response_5, response_6
        - Additional columns may include link information
        
        Returns:
            List of dictionaries with intent data including intent_id and responses
        """
        if not os.path.exists(self.excel_file_path):
            return self._get_mock_intents_and_responses()
        
        try:
            # Read with row 1 as header (0-indexed, so header=1 means row 2 in Excel, which has intent_id, patterns, response_1, etc.)
            df = pd.read_excel(self.excel_file_path, sheet_name='Intents & Responses', header=1)
        except Exception as e:
            print(f"Error reading Intents & Responses sheet: {e}")
            return self._get_mock_intents_and_responses()
        
        if df.empty:
            return self._get_mock_intents_and_responses()
        
        result = []
        
        # Expected columns: intent_id, patterns, response_1, response_2, response_3, response_4, response_5, response_6, Zone, Specific Tools
        # Process each row
        for idx, row in df.iterrows():
            # Get intent_id (first column)
            intent_id = row.iloc[0] if len(row) > 0 else None
            
            if pd.notna(intent_id) and str(intent_id).strip():
                intent_id = str(intent_id).strip()
                
                # Skip if it's a header row or empty
                if intent_id.lower() == 'intent_id' or not intent_id:
                    continue
                
                intent_dict = {
                    'intent_id': intent_id,
                    'patterns': str(row.iloc[1]).strip() if len(row) > 1 and pd.notna(row.iloc[1]) else "",
                }
                
                # Map response columns (response_1 through response_6)
                for i in range(1, 7):
                    col_name = f'response_{i}'
                    if col_name in df.columns and pd.notna(row[col_name]):
                        intent_dict[f'response_variation_{i}'] = str(row[col_name]).strip()
                
                # Check for Zone column
                if 'Zone' in df.columns and pd.notna(row.get('Zone')):
                    zone_name = str(row['Zone']).strip().lower()
                    # Map zone name to zone key
                    if 'resilience' in zone_name:
                        intent_dict['zone'] = 'resilience'
                    elif 'creativity' in zone_name:
                        intent_dict['zone'] = 'creativity'
                    elif 'focus' in zone_name:
                        intent_dict['zone'] = 'focus'
                    elif 'synergy' in zone_name:
                        intent_dict['zone'] = 'synergy'
                
                # If zone not found in column, determine from intent_id
                if 'zone' not in intent_dict:
                    zone = self._determine_zone_from_intent_id(intent_id)
                    if zone:
                        intent_dict['zone'] = zone
                
                # Check for link columns or specific tools
                if 'Specific Tools' in df.columns and pd.notna(row.get('Specific Tools')):
                    tools = str(row['Specific Tools']).strip()
                    if 'mind-n' in tools.lower() or 'mindn' in tools.lower() or 'app' in tools.lower():
                        intent_dict['suggested_link_type'] = 'mind_n_app'
                    elif 'mind gym' in tools.lower() or 'mindgym' in tools.lower() or 'gym' in tools.lower():
                        intent_dict['suggested_link_type'] = 'mind_gym'
                
                # Check for activity link column (e.g., Activity URL, Activity Link, etc.)
                activity_link_columns = ['Activity URL', 'Activity Link', 'Activity', 'Link', 'URL']
                for col in activity_link_columns:
                    if col in df.columns and pd.notna(row.get(col)):
                        activity_url = str(row[col]).strip()
                        if activity_url and activity_url.startswith('http'):
                            intent_dict['activity_url'] = activity_url
                            break
                
                # Check for intervention text column
                intervention_columns = ['Intervention', 'Intervention Text', 'Intervention Response', 'Program Description']
                for col in intervention_columns:
                    if col in df.columns and pd.notna(row.get(col)):
                        intervention_text = str(row[col]).strip()
                        if intervention_text:
                            intent_dict['intervention_text'] = intervention_text
                            break
                
                # Set default suggested_link_type if not set
                if 'suggested_link_type' not in intent_dict:
                    intent_dict['suggested_link_type'] = 'mind_gym'
                
                # Only add if we have at least one response
                if any(key.startswith('response_variation_') for key in intent_dict.keys()):
                    result.append(intent_dict)
        
        if not result:
            return self._get_mock_intents_and_responses()
        
        return result
    
    def _determine_zone_from_intent_id(self, intent_id: str) -> str:
        """Determine zone from intent_id."""
        intent_lower = intent_id.lower()
        if 'resilience' in intent_lower or 'pressure' in intent_lower or 'stress' in intent_lower or 'stamina' in intent_lower:
            return 'resilience'
        elif 'creativity' in intent_lower or 'creative' in intent_lower or 'ideation' in intent_lower or 'problem_reframing' in intent_lower:
            return 'creativity'
        elif 'focus' in intent_lower or 'attention' in intent_lower or 'flow' in intent_lower or 'distraction' in intent_lower:
            return 'focus'
        elif 'synergy' in intent_lower or 'team' in intent_lower or 'collaboration' in intent_lower or 'communication' in intent_lower or 'trust' in intent_lower:
            return 'synergy'
        return 'resilience'  # Default
    
    def _get_mock_implementation_guide(self) -> List[Dict[str, Any]]:
        """Mock data for Implementation Guide when Excel is not available."""
        return [
            {
                "Step": "1. Intent Matching",
                "Description": "Recognize user input patterns",
                "Details": "System matches user input against pattern variations",
                "Comment": ""
            }
        ]
    
    def _get_mock_use_cases(self) -> List[Dict[str, Any]]:
        """Mock data for Use Cases when Excel is not available."""
        return [
            {
                "mindN Zone": "Resilience Zone",
                "Use Case": "High-Performance Team Under Pressure",
                "Key Focus": "Managing stretch targets, tight deadlines",
                "Intents Created": "resilience_pressure, executing_under_pressure"
            }
        ]
    
    def _get_mock_intents_and_responses(self) -> List[Dict[str, Any]]:
        """Mock data for Intents & Responses when Excel is not available."""
        return [
            {
                "intent_id": "resilience_pressure",
                "zone": "resilience",
                "response_variation_1": "I hear you—intense pressure is real, and it takes a toll.",
                "response_variation_2": "I recognize this pattern—pressure often reveals where systems are weak.",
                "response_variation_3": "Let's diagnose what's happening: Pressure without adequate mental preparation creates activation without resilience.",
                "response_variation_4": "I understand the struggle. When stakes are high, execution becomes harder.",
                "response_variation_5": "That's a tough position. When performance expectations exceed mental resources, something has to give.",
                "response_variation_6": "What I'm observing: Performance under stress typically drops due to mental fatigue, not capability loss.",
                "suggested_link_type": "mind_gym"
            }
        ]

