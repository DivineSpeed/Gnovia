import { gql } from '@apollo/client';

// ── User Mutations ──

export const UPDATE_PROFILE = gql`
  mutation UpdateProfile($input: UpdateProfileInput!) {
    updateProfile(input: $input) {
      id
      displayName
      avatarUrl
    }
  }
`;

export const UPDATE_PREFERENCES = gql`
  mutation UpdatePreferences($input: UpdatePreferencesInput!) {
    updatePreferences(input: $input) {
      id
      travelStyle
      budgetRange
      preferredClimate
      interests { id name icon }
      dietaryRestrictions
    }
  }
`;

export const TOGGLE_FAVORITE = gql`
  mutation ToggleFavorite($destinationId: ID!) {
    toggleFavorite(destinationId: $destinationId) {
      isFavorited
      destination { id name }
    }
  }
`;

// ── Trip Mutations ──

export const CREATE_TRIP = gql`
  mutation CreateTrip($input: CreateTripInput!) {
    createTrip(input: $input) {
      id
      name
      status
      startDate
      endDate
    }
  }
`;

export const UPDATE_TRIP = gql`
  mutation UpdateTrip($id: ID!, $input: UpdateTripInput!) {
    updateTrip(id: $id, input: $input) {
      id
      name
      status
      startDate
      endDate
      totalBudget
      coverImageUrl
    }
  }
`;

export const DELETE_TRIP = gql`
  mutation DeleteTrip($id: ID!) {
    deleteTrip(id: $id)
  }
`;

export const ADD_TRIP_DESTINATION = gql`
  mutation AddTripDestination($tripId: ID!, $input: AddTripDestinationInput!) {
    addTripDestination(tripId: $tripId, input: $input) {
      id
      destination { id name }
      arrivalDate
      departureDate
      order
    }
  }
`;

export const REMOVE_TRIP_DESTINATION = gql`
  mutation RemoveTripDestination($id: ID!) {
    removeTripDestination(id: $id)
  }
`;

// ── Itinerary Mutations ──

export const ADD_ITINERARY_DAY = gql`
  mutation AddItineraryDay($tripDestinationId: ID!, $input: AddItineraryDayInput!) {
    addItineraryDay(tripDestinationId: $tripDestinationId, input: $input) {
      id
      date
      dayNumber
      notes
    }
  }
`;

export const ADD_ITINERARY_ACTIVITY = gql`
  mutation AddItineraryActivity($itineraryDayId: ID!, $input: AddItineraryActivityInput!) {
    addItineraryActivity(itineraryDayId: $itineraryDayId, input: $input) {
      id
      activity { id name }
      startTime
      endTime
      status
    }
  }
`;

export const REMOVE_ITINERARY_DAY = gql`
  mutation RemoveItineraryDay($id: ID!) {
    removeItineraryDay(id: $id)
  }
`;

export const REMOVE_ITINERARY_ACTIVITY = gql`
  mutation RemoveItineraryActivity($id: ID!) {
    removeItineraryActivity(id: $id)
  }
`;

// ── Admin: Destination Mutations ──

export const CREATE_DESTINATION = gql`
  mutation CreateDestination($input: CreateDestinationInput!) {
    createDestination(input: $input) {
      id
      name
      description
      imageUrl
      lat
      lng
      climate
      avgBudgetPerDay
      bestSeason
      country { id name }
    }
  }
`;

export const UPDATE_DESTINATION = gql`
  mutation UpdateDestination($id: ID!, $input: UpdateDestinationInput!) {
    updateDestination(id: $id, input: $input) {
      id
      name
      description
      imageUrl
      lat
      lng
      climate
      avgBudgetPerDay
      bestSeason
      country { id name }
    }
  }
`;

export const DELETE_DESTINATION = gql`
  mutation DeleteDestination($id: ID!) {
    deleteDestination(id: $id)
  }
`;

// ── Admin: Activity Mutations ──

export const CREATE_ACTIVITY = gql`
  mutation CreateActivity($input: CreateActivityInput!) {
    createActivity(input: $input) {
      id
      name
      type
      duration
      estimatedCost
      rating
      description
      destination { id name }
    }
  }
`;

export const UPDATE_ACTIVITY = gql`
  mutation UpdateActivity($id: ID!, $input: UpdateActivityInput!) {
    updateActivity(id: $id, input: $input) {
      id
      name
      type
      duration
      estimatedCost
      rating
      description
      destination { id name }
    }
  }
`;

export const DELETE_ACTIVITY = gql`
  mutation DeleteActivity($id: ID!) {
    deleteActivity(id: $id)
  }
`;
