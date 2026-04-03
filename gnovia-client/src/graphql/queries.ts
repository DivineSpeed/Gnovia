import { gql } from '@apollo/client';

// ── Destination Queries ──

export const GET_DESTINATIONS = gql`
  query GetDestinations(
    $filter: DestinationFilter
    $pagination: PaginationInput
    $sort: DestinationSortInput
  ) {
    destinations(filter: $filter, pagination: $pagination, sort: $sort) {
      edges {
        cursor
        node {
          id
          name
          description
          imageUrl
          climate
          avgBudgetPerDay
          bestSeason
          lat
          lng
          country {
            id
            name
            code
            flagUrl
            riskLevel
          }
          travelScore {
            overall
            weatherScore
            safetyScore
            seasonScore
            crowdScore
            reasoning
            computedAt
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
        totalCount
      }
    }
  }
`;

export const GET_DESTINATION = gql`
  query GetDestination($id: ID!) {
    destination(id: $id) {
      id
      name
      description
      imageUrl
      photos
      lat
      lng
      timezone
      bestSeason
      avgBudgetPerDay
      climate
      country {
        id
        name
        code
        alpha2Code
        flagUrl
        riskLevel
        region
        capital
        population
      }
      activities {
        id
        name
        description
        duration
        estimatedCost
        rating
        type
        imageUrl
        categories {
          id
          name
          icon
        }
      }
      weather {
        temperature
        feelsLike
        tempMin
        tempMax
        humidity
        condition
        description
        icon
        windSpeed
        suitability
        fetchedAt
      }
      travelScore {
        overall
        weatherScore
        safetyScore
        seasonScore
        crowdScore
        reasoning
        computedAt
      }
    }
  }
`;

// ── Country Queries ──

export const GET_COUNTRIES = gql`
  query GetCountries($filter: CountryFilter, $pagination: PaginationInput) {
    countries(filter: $filter, pagination: $pagination) {
      edges {
        node {
          id
          name
          code
          region
          riskLevel
          flagUrl
          population
        }
      }
      pageInfo {
        hasNextPage
        endCursor
        totalCount
      }
    }
  }
`;

// ── Activity Queries ──

export const GET_DESTINATION_ACTIVITIES = gql`
  query GetDestinationActivities($destinationId: ID!) {
    activities(filter: { destinationId: $destinationId }, pagination: { first: 100 }) {
      edges {
        node {
          id
          name
          type
          duration
          estimatedCost
        }
      }
    }
  }
`;

// ── Category Queries ──

export const GET_CATEGORIES = gql`
  query GetCategories {
    categories {
      id
      name
      icon
    }
  }
`;

// ── User Queries ──

export const GET_ME = gql`
  query GetMe {
    me {
      id
      email
      displayName
      avatarUrl
      role
      preferences {
        id
        travelStyle
        budgetRange
        preferredClimate
        interests {
          id
          name
          icon
        }
        dietaryRestrictions
      }
      favorites {
        id
        name
        imageUrl
        country {
          name
          flagUrl
        }
      }
    }
  }
`;

// ── Trip Queries ──

export const GET_MY_TRIPS = gql`
  query GetMyTrips($filter: TripFilter, $pagination: PaginationInput) {
    myTrips(filter: $filter, pagination: $pagination) {
      edges {
        node {
          id
          name
          startDate
          endDate
          status
          totalBudget
          currency
          coverImageUrl
        }
      }
      pageInfo {
        hasNextPage
        endCursor
        totalCount
      }
    }
  }
`;

export const GET_TRIP = gql`
  query GetTrip($id: ID!) {
    trip(id: $id) {
      id
      name
      startDate
      endDate
      status
      totalBudget
      currency
      coverImageUrl
      notes
      destinations {
        id
        destination {
          id
          name
          imageUrl
          country { name flagUrl }
        }
        arrivalDate
        departureDate
        order
        transportMode
        days {
          id
          date
          dayNumber
          notes
          activities {
            id
            activity {
              id
              name
              type
              estimatedCost
            }
            startTime
            endTime
            status
          }
        }
      }
    }
  }
`;

// ── Smart Suggest ──

export const GET_SMART_SUGGEST = gql`
  query GetSmartSuggest($input: SmartSuggestInput) {
    smartSuggest(input: $input) {
      generatedAt
      suggestions {
        rank
        reasoning
        destination {
          id
          name
          description
          imageUrl
          climate
          avgBudgetPerDay
          bestSeason
          country {
            name
            flagUrl
            riskLevel
          }
        }
        score {
          overall
          weatherScore
          safetyScore
          seasonScore
          crowdScore
          reasoning
        }
      }
    }
  }
`;
