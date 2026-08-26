"""Provider boundary for weather context discovery."""

from abc import ABC, abstractmethod

from app.models.weather import ProviderWeatherRequest, ProviderWeatherResult


class WeatherProvider(ABC):
    @abstractmethod
    def fetch_weather(self, request: ProviderWeatherRequest) -> ProviderWeatherResult:
        """Return provider-native weather data for the requested location and dates."""

